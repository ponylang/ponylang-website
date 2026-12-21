import os
import re

from playwright.sync_api import expect, sync_playwright


BASE = os.environ.get("PREVIEW_URL", "http://127.0.0.1:4321")
ACTORS = "/learn/tutorial/types/actors/"
BATCH = "/use/patterns/asynchronous/batch-and-yield/"
PAGES = {
    ACTORS: "Actors",
    BATCH: "Batch and Yield",
    "/blog/archive/": "Blog archive",
    "/": "More safe concurrency than you can shake a stick at",
    "/discover/": "Discover Pony",
    "/learn/": "Learn Pony",
    "/learn/tutorial/": "Pony tutorial",
    "/use/": "Use Pony",
    "/use/patterns/": "Pony patterns",
    "/contribute/": "Contribute",
    "/community/": "Community",
    "/blog/": "Pony blog",
    "/faq/": "FAQ",
    "/site-map/": "Site map",
}


def check_pages(page):
    titles = set()
    for path, heading in PAGES.items():
        response = page.goto(BASE + path)
        assert response.status == 200, path
        expect(page.locator("h1")).to_have_text(heading)
        titles.add(page.title())
        page.evaluate("document.fonts.ready")
        assert page.evaluate(
            "document.documentElement.scrollWidth <= document.documentElement.clientWidth"
        ), path
        if path not in ("/", "/site-map/"):
            active = page.locator('nav[aria-label="Main"] [aria-current]')
            expect(active).to_have_attribute("href", "/" + path.split("/")[1] + "/")
    assert len(titles) == len(PAGES), titles


def check_controls(page, compact):
    page.goto(BASE)
    page.keyboard.press("Tab")
    page.keyboard.press("Enter")
    expect(page.locator("main")).to_be_focused()
    menu = page.get_by_role("button", name="Menu")
    discover = page.get_by_role("link", name="Discover", exact=True)
    if compact:
        menu.press("Enter")
        page.keyboard.press("Tab")
        expect(discover).to_be_focused()
        page.keyboard.press("Escape")
        expect(menu).to_be_focused()
        expect(discover).to_be_hidden()
        menu.click()
    else:
        expect(menu).to_be_hidden()
    discover.click()
    expect(page).to_have_url(BASE + "/discover/")
    page.wait_for_load_state("load")
    theme = page.get_by_label("Color theme")
    background = "getComputedStyle(document.documentElement).backgroundColor"
    light = page.evaluate(background)
    theme.select_option("dark")
    page.reload()
    expect(theme).to_have_value("dark")
    assert page.evaluate(background) != light
    page.emulate_media(color_scheme="dark")
    theme.select_option("light")
    assert page.evaluate(background) == light
    theme.select_option("")
    assert page.evaluate(background) != light

    page.keyboard.press("Control+k")
    query = page.get_by_role("searchbox")
    expect(query).to_be_focused()
    query.fill('"zznomatch"')
    expect(page.locator("dialog [role=status]")).to_contain_text("No results")
    query.fill("Asynchronous")
    page.locator('dialog a[href="/use/patterns/#whats-here"]').click()
    expect(page).to_have_url(BASE + "/use/patterns/#whats-here")
    expect(page.locator("#whats-here")).to_be_focused()
    page.get_by_role("button", name="Search").click()
    page.keyboard.press("Escape")
    expect(page.get_by_role("dialog")).to_be_hidden()


def check_steady_search(page):
    page.goto(BASE + '/learn/')
    page.locator('#search').click()
    dialog = page.locator('dialog')
    query = dialog.get_by_role('searchbox')
    area = dialog.locator('.matches')
    expect(area.locator('li')).to_have_count(45)
    height = dialog.bounding_box()['height']
    top = query.bounding_box()['y']
    before, after, inactive = area.evaluate("""area => {
        area.scrollTop = area.scrollHeight
        const snapshot = () => [area.scrollTop, area.querySelectorAll('li').length,
                                area.querySelector('button').hidden]
        const before = snapshot()
        const input = document.querySelector('dialog input')
        input.value = 'hello world'
        input.dispatchEvent(new Event('input'))
        return [before, snapshot(), area.inert]
    }""")
    assert before == after and before[0] > 0 and inactive, (before, after, inactive)
    expect(area).to_have_attribute('aria-busy', 'false')
    expect(area.locator('a[href="/learn/tutorial/getting-started/how-it-works/"]')).to_be_visible()
    assert area.evaluate('area => !area.inert && area.scrollTop === 0')
    query.fill('"zznomatch"')
    expect(dialog.locator('[role=status]')).to_contain_text('No results')
    expect(area.locator('li')).to_have_count(0)
    expect(query).to_be_focused()
    assert dialog.bounding_box()['height'] == height
    assert query.bounding_box()['y'] == top


def check_search(page):
    page.goto(BASE)
    page.locator('#search').click()
    query = page.get_by_role("searchbox")
    results = page.locator("dialog li a")
    status = page.locator("dialog [role=status]")
    query.fill('"zznomatch"')
    query.fill("Pony")
    expect(status).to_have_text(re.compile(r"\d+ results"))
    expect(results).to_have_count(45)
    results.last.press("ArrowDown")
    expect(page.locator('#more')).to_be_focused()
    page.keyboard.press("ArrowDown")
    expect(page.locator('#more')).to_be_focused()
    page.keyboard.press("ArrowUp")
    expect(results.last).to_be_focused()
    page.keyboard.press("ArrowDown")
    page.keyboard.press("Enter")
    expect(results).to_have_count(90)
    expect(results.nth(45)).to_be_focused()
    for name in ("Tutorial", "Blog", "Docs", "Patterns", "All"):
        button = page.locator('.filters').get_by_role("button", name=name, exact=True)
        button.click()
        expect(button).to_have_attribute("aria-pressed", "true")
        expect(page.locator('dialog .matches')).to_have_attribute('aria-busy', 'false')
        expect(status).to_have_text(re.compile(r"\d+ results"))
        kinds = {label.split(" / ")[0] for label in page.locator("dialog small").all_text_contents()}
        if name != "All":
            assert kinds == {name}, (name, kinds)
    query.fill("batch yield")
    page.locator('dialog a[href="' + BATCH + '"]').click()
    expect(page).to_have_url(BASE + BATCH)
    page.go_back()
    expect(query).to_have_value("batch yield")
    expect(page.locator('dialog a[href="' + BATCH + '"]')).to_be_focused()


def check_keyboard_search(page):
    page.goto(BASE + "/learn/")
    press = page.keyboard.press
    press("Control+k")
    query = page.get_by_role("searchbox")
    filters = page.get_by_role("toolbar", name="Filter results")
    results = page.locator("dialog li a")
    hint = page.locator("#search-keys")
    expect(hint).to_be_visible()
    expect(query).to_have_accessible_description(hint.inner_text())
    expect(filters).to_have_accessible_description(hint.inner_text())
    query.fill("actor")
    expect(page.locator("dialog .matches")).to_have_attribute("aria-busy", "false")
    press("ArrowLeft")
    assert query.evaluate("field => field.selectionStart") == 4
    press("Shift+ArrowDown")
    expect(query).to_be_focused()
    query.dispatch_event("keydown", {"key": "ArrowDown", "isComposing": True, "bubbles": True})
    expect(query).to_be_focused()
    press("ArrowDown")
    expect(results.first).to_be_focused()
    press("ArrowDown")
    expect(results.nth(1)).to_be_focused()
    press("ArrowUp")
    expect(results.first).to_be_focused()
    press("ArrowUp")
    expect(query).to_be_focused()
    press("Tab")
    expect(filters.get_by_text("Docs", exact=True)).to_be_focused()
    expect(results.first.locator("small")).to_contain_text("Docs")
    for key, name in (("Tab", "Tutorial"), ("Tab", "Patterns"), ("Tab", "Blog"),
                      ("Tab", "All"), ("Shift+Tab", "Blog"), ("ArrowRight", "All"),
                      ("ArrowLeft", "Blog"), ("Tab", "All")):
        press(key)
        selected = filters.get_by_text(name, exact=True)
        expect(selected).to_be_focused()
        expect(selected).to_have_attribute("aria-pressed", "true")
    filters.get_by_text("Docs", exact=True).focus()
    expect(filters.get_by_text("All", exact=True)).to_have_attribute("aria-pressed", "true")
    press("ArrowRight")
    selected = filters.get_by_text("Tutorial", exact=True)
    expect(selected).to_be_focused()
    expect(selected).to_have_attribute("aria-pressed", "true")
    expect(query).to_have_value("actor")
    press("ArrowDown")
    expect(results.first).to_be_focused()
    expect(results.first.locator("small")).to_contain_text("Tutorial")
    press("Shift+Tab")
    expect(selected).to_be_focused()
    press("ArrowUp")
    expect(query).to_be_focused()
    press("Tab")
    expect(filters.get_by_text("Patterns", exact=True)).to_be_focused()
    press("Shift+Tab")
    expect(selected).to_be_focused()
    press("ArrowDown")
    expect(results.first).to_be_focused()
    press("Tab")
    expect(results.nth(1)).to_be_focused()
    press("Shift+Tab")
    expect(results.first).to_be_focused()
    href = results.first.get_attribute("href")
    press("Enter")
    expect(page).to_have_url(BASE + href)
    page.go_back()
    expect(results.first).to_be_focused()
    press("ArrowUp")
    query.fill("zznomatch")
    expect(page.locator("dialog [role=status]")).to_contain_text("No results")
    press("ArrowDown")
    expect(query).to_be_focused()
    press("Shift+Tab")
    expect(page.get_by_role("button", name="Close", exact=True)).to_be_focused()
    press("Tab")
    expect(query).to_be_focused()
    press("Tab")
    expect(filters.get_by_text("Patterns", exact=True)).to_be_focused()
    press("Escape")
    expect(page.locator("dialog")).to_be_hidden()


def check_early_search(page):
    images = []
    page.route("**/*", lambda route: images.append(route)
               if route.request.resource_type == "image" else route.continue_())
    page.goto(BASE + "/learn/", wait_until="domcontentloaded")
    page.locator("#search").click()
    query = page.get_by_role("searchbox")
    query.fill("actor")
    assert page.evaluate("document.readyState") != "complete"
    for image in images:
        image.continue_()
    page.wait_for_load_state("load")
    expect(query).to_be_focused()
    expect(query).to_have_value("actor")


def check_archive(page):
    archive = BASE + "/blog/archive/"
    page.goto(archive)
    rows = page.locator("#archive li:visible")
    expect(rows).to_have_count(10)
    page.locator("#older").click()
    expect(page.locator("#count")).to_contain_text("Posts 11–20")
    page.locator("#show").select_option("weekly")
    expect(page).to_have_url(archive + "?show=weekly")
    page.locator("#year").select_option("2026")
    expect(page).to_have_url(archive + "?show=weekly&year=2026")
    expect(rows).to_have_count(10)
    expect(page.locator('#archive li[data-year="2026"][data-topics~="weekly"]:visible')).to_have_count(10)
    page.go_back()
    expect(page.locator("#year")).to_have_value("")
    page.goto(archive + "?show=finite-recursive-type-aliases&year=2020")
    expect(rows).to_have_count(0)
    expect(page.locator("#count")).to_contain_text("No posts")
    page.locator("#clear").click()
    expect(rows).to_have_count(10)
    page.goto(archive + "?page=99999")
    expect(page.locator("#older")).to_be_hidden()
    expect(page.locator("#newer")).to_be_visible()


def check_readers(page):
    page.goto(BASE)
    page.locator("#guest").select_option("Bob")
    for step in range(2, 8):
        page.locator("#step").click()
        expect(page.locator("#counter")).to_contain_text(f"Event {step} of 7")
    expect(page.locator("#step")).to_be_disabled()
    expect(page.locator("#position")).to_contain_text("Bob")
    page.locator("#prev").click()
    expect(page.locator("#step")).to_be_enabled()
    page.goto(BASE + ACTORS)
    expect(page.locator(".side [aria-current]")).to_have_text("Actors")
    page.locator('.paging [rel=next]').click()
    expect(page).to_have_url(BASE + "/learn/tutorial/types/traits-and-interfaces/")
    page.locator('.paging [rel=prev]').click()
    page.locator('article a[href="' + BATCH + '"]').last.click()
    expect(page).to_have_url(BASE + BATCH)
    expect(page.locator('#experiment, [name=batch-size]')).to_have_count(0)
    expect(page.locator('.prose #solution')).to_have_text('Solution')
    solution = page.locator('.prose #solution ~ pre[data-language="pony"] code').first
    expect(solution).to_contain_text('_batch_size: USize')
    expect(solution.get_by_text('actor', exact=True).first).to_have_css('color', 'rgb(255, 195, 105)')
    page.goto(BASE + "/discover/what-makes-pony-different/memory-safe/")
    page.locator('[name=property-choice][value="1"]').check()
    expect(page.locator(".propResult:visible")).to_contain_text("No guest found")
    page.goto(BASE + "/learn/tutorial/expressions/ops/")
    expect(page.locator("table").first).to_be_visible()


def check_diagrams(page):
    for route, count in {
        "/blog/2026/05/inside-ponys-finite-recursive-type-aliases/": 12,
        "/blog/2026/05/round-and-round/": 4,
        "/blog/2026/03/stallion-an-http-server-built-different/": 3,
        "/use/patterns/code-sharing/embed-and-delegate/": 1,
        "/use/patterns/object-capabilities/authority-hierarchy/": 2,
    }.items():
        page.goto(BASE + route)
        expect(page.locator(".mermaid svg")).to_have_count(count, timeout=12000)
        expect(page.locator(".mermaid .error-icon")).to_have_count(0)


def check_navigation(page):
    page.goto(BASE + ACTORS)
    page.locator('#search').click()
    dialog = page.locator('dialog')
    query = dialog.get_by_role('searchbox')
    expect(dialog.locator('li')).to_have_count(45)
    dialog.get_by_role('button', name='Tutorial').click()
    query.fill("introduction")
    intro = dialog.locator('a[href="/learn/tutorial/introduction/"] small')
    expect(intro).to_have_text('Tutorial')
    query.fill("reference capabilities")
    chapter = '/learn/tutorial/reference-capabilities/'
    tutorial = chapter + 'reference-capabilities/'
    first = dialog.locator('li a').first
    expect(first).to_have_attribute('href', tutorial)
    expect(first.locator('p')).not_to_be_empty()
    dialog.get_by_role("button", name="All", exact=True).click()
    expect(dialog.locator('li a strong').nth(1)).to_have_text('Reference Capabilities')
    expect(dialog.locator('li a').nth(2)).to_have_attribute('href', '/learn/reference-capabilities/')
    assert [a.get_attribute('href') for a in dialog.locator('li a').all()[:3]] == [
        tutorial, chapter, '/learn/reference-capabilities/']
    expect(first.locator('small')).to_contain_text('Lesson')
    expect(dialog.locator('li small').nth(1)).to_contain_text('Chapter overview')
    expect(dialog.locator('li small').nth(2)).to_contain_text('Resource guide')
    query.fill("zznomatch")
    expect(dialog.locator('[role=status]')).to_contain_text("No results")
    query.fill("capabil")
    expect(first).to_be_visible()
    query.fill("behaviours")
    result = dialog.locator('a[href="' + ACTORS + '#behaviours"]')
    result.press("Enter")
    expect(page.locator("#behaviours")).to_be_focused()
    expect(dialog).to_be_hidden()
    page.go_back()
    expect(result).to_be_focused()
    page.go_forward()
    expect(page.locator("#behaviours")).to_be_focused()
    expect(dialog).to_be_hidden()
    page.go_back()
    expect(result).to_be_focused()
    page.keyboard.press("Escape")
    expect(page.locator("#search")).to_be_focused()

    page.goto(BASE + BATCH)
    same_page = dialog.locator('a[href="' + BATCH + '"]')
    for group in ('All', 'Patterns'):
        page.locator('#search').click()
        dialog.get_by_role('button', name=group, exact=True).click()
        query.fill('batch yield')
        same_page.click()
        expect(dialog).to_be_hidden()
    for group in ('Patterns', 'All'):
        page.go_back()
        expect(page).to_have_url(BASE + BATCH)
        expect(dialog.locator('[aria-pressed=true]')).to_have_text(group)
        expect(same_page).to_be_focused()
    page.keyboard.press('Escape')
    page.keyboard.press("Control+k")
    expect(query).to_have_value("")
    query.fill("Pony")
    dialog.get_by_role("button", name="Blog", exact=True).click()
    expect(dialog.locator("li a small").first).to_contain_text("Blog")
    page.locator("#more").click()
    selection = dialog.locator('li a').nth(45)
    expect(selection).to_be_focused()
    href = selection.get_attribute("href")
    selection.press("Enter")
    expect(page).to_have_url(BASE + href)
    page.go_back()
    expect(query).to_have_value("Pony")
    expect(dialog.locator('[aria-pressed=true]')).to_have_text("Blog")
    expect(selection).to_have_attribute("href", href)
    expect(selection).to_be_focused()
    expect(selection).to_be_in_viewport()
    assert dialog.evaluate("d => d.scrollWidth <= d.clientWidth")
    page.keyboard.press("Escape")
    expect(page.locator("#search")).to_be_focused()


def check_interactions(page):
    page.goto(BASE)
    page.emulate_media(reduced_motion="reduce")
    page.locator('#play').press('Enter')
    expect(page.locator('#play')).to_have_text('Pause')
    page.keyboard.press('Control+k')
    expect(page.locator('#play')).to_have_text('Play')
    page.keyboard.press('Escape')
    expect(page.locator('#play')).to_be_focused()
    for guest in ("Bob", "Carol", "Alice"):
        page.locator('#guest').select_option(guest)
        line = page.locator('.actorCard .marked code')
        expect(line).to_have_text(f'party.add_friend("{guest}")')
        for _ in range(6):
            page.locator('#step').press("Enter")
        expect(page.locator("#position")).to_contain_text(guest)
        expect(line).to_have_text('if attending then' if guest == 'Bob' else '_guests.push(name)')
    page.locator("#full summary").press("Enter")
    player = page.locator(".player").bounding_box()
    source = page.locator("#full pre").bounding_box()
    assert (source["x"], source["width"]) == (player["x"], player["width"]), (source, player)
    assert page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth")
    page.goto(BASE + BATCH)
    if page.viewport_size['width'] < 800:
        for section in ('.side', '.outline'):
            summary = page.locator(section + ' > details > summary')
            summary.press('Enter')
            expect(page.locator(section + ' a').first).to_be_visible()
            summary.press('Enter')
            expect(page.locator(section + ' a').first).to_be_hidden()
    for name in ('type-safe', 'memory-safe', 'data-race-free', 'deadlock-free',
                 'exception-safe', 'native-code', 'compatible-with-c'):
        page.goto(BASE + '/discover/what-makes-pony-different/' + name + '/')
        options = page.locator('.propExperiment input')
        assert '\n' in page.locator('.propCode:visible code').first.inner_text(), name
        if name == 'data-race-free':
            image = page.locator('.propFractal img').bounding_box()
            row = page.locator('.propFractal > div > span').bounding_box()
            assert row and abs(row['y'] - image['y'] - 10 * image['height'] / 24) < 1
            assert abs(row['height'] - image['height'] / 24) < 1
        count = 3 if name == "exception-safe" else 2
        expect(options).to_have_count(count)
        options.first.focus()
        results = set()
        for step in range(count):
            page.keyboard.press('ArrowRight')
            current = (step + 1) % count
            expect(options.nth(current)).to_be_checked()
            output = page.locator('.propResult:visible')
            expect(output).to_have_count(1)
            results.add(output.inner_text())
            expect(page.locator('.propAnnounce')).to_have_text(output.text_content())
        assert len(results) == count, name
    page.goto(BASE + '/use/')
    page.evaluate("Object.defineProperty(navigator,'clipboard',{value:undefined})")
    page.locator('.quickCommand button').press('Enter')
    expect(page.locator('#installCommand')).to_be_focused()
    assert page.locator('#installCommand').evaluate(
        'input => input.selectionStart === 0 && input.selectionEnd === input.value.length')


def check_overlap(page):
    page.route("**/pagefind/pagefind.js", lambda route: route.fulfill(
        content_type="text/javascript", body="""
        const shared = {meta: {title: 'Test'}, filters: {kind: ['Docs']},
          url: '/learn/', sub_results: [], excerpt: ''}
        export async function search(term, options) {
          if (!term) return {results: []}
          if (term === 'unavailable') throw new Error('unavailable')
          if (term === 'many') return {results: Array.from({length: 46}, (_, index) => ({
            data: async () => {
              if (index === 45) await new Promise(resolve => window.resumeBatch = resolve)
              return {...shared, url: '/learn/' + index}
            }
          }))}
          return {results: [
            {data: async () => {
              if (term === 'old' && options.filters) return {...shared, plain_excerpt: options.filters.kind}
              if (term === 'old') await new Promise(resolve => window.resumeOld = resolve)
              shared.plain_excerpt = term
              return shared
            }},
            {data: async () => {
              if (term === 'new') await new Promise(resolve => window.resumeNew = resolve)
              return {...shared, url: '/use/', plain_excerpt: '<b>text</b>'}
            }}
          ]}
        }
    """))
    page.goto(BASE)
    page.locator('#search').click()
    query = page.get_by_role('searchbox')
    area = page.locator('dialog .matches')
    query.fill('seed')
    expect(area.locator('li p').first).to_have_text('seed')
    query.fill("old")
    page.wait_for_function("!!window.resumeOld")
    query.fill("new")
    page.wait_for_function("!!window.resumeNew")
    page.evaluate("window.resumeOld()")
    expect(area.locator('li p').first).to_have_text('seed')
    expect(area).to_have_attribute('aria-busy', 'true')
    assert area.evaluate('area => area.inert')
    page.keyboard.press("ArrowDown")
    expect(query).to_be_focused()
    page.keyboard.down("Control")
    page.evaluate("window.resumeNew()")
    expect(page.locator('dialog li p')).to_have_text(['new', '<b>text</b>'])
    expect(area.locator('a').first).to_be_focused()
    page.keyboard.up("Control")
    selected = page.locator('.filters [aria-pressed=true]')
    for move, category in ((selected.focus, "All"), (lambda: page.keyboard.press("Tab"), "Docs")):
        page.evaluate("window.resumeOld = null")
        query.fill("old")
        page.wait_for_function("!!window.resumeOld")
        page.keyboard.press("ArrowDown")
        move()
        expect(selected).to_have_text(category)
        if category == "Docs":
            expect(area.locator('li p').first).to_have_text('Docs')
        page.evaluate("window.resumeOld()")
        expect(area).to_have_attribute("aria-busy", "false")
        expect(selected).to_be_focused()
    expect(area.locator('li p').first).to_have_text('Docs')
    query.fill("many")
    expect(page.locator("#more")).to_be_visible()
    page.locator("#more").press("Enter")
    page.wait_for_function("!!window.resumeBatch")
    page.keyboard.press("Control+k")
    page.keyboard.press("ArrowDown")
    expect(area.locator('a').first).to_be_focused()
    page.evaluate("window.resumeBatch()")
    expect(area.locator("a")).to_have_count(46)
    expect(area.locator('a').first).to_be_focused()
    query.fill('unavailable')
    expect(page.locator('dialog [role=status]')).to_have_text('Search is unavailable.')
    expect(page.locator('dialog li')).to_have_count(0)
    expect(area).to_have_attribute('aria-busy', 'false')
    assert not area.evaluate('area => area.inert')


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (320, 390, 980, 981, 1440):
        page = browser.new_page(viewport={"width": width, "height": 900},
                                color_scheme="light")
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
        check_pages(page)
        check_controls(page, width <= 980)
        if width in (320, 1440):
            check_readers(page)
            check_steady_search(page)
            check_search(page)
            check_keyboard_search(page)
            check_archive(page)
            check_diagrams(page)
            check_navigation(page)
            check_interactions(page)
        assert not errors, errors
        page.close()
        print(f"Checked {len(PAGES)} pages and controls at {width}px")
    page = browser.new_page(java_script_enabled=False,
                            viewport={"width": 320, "height": 800})
    check_pages(page)
    page.get_by_role("navigation", name="Main").get_by_text("FAQ", exact=True).click()
    groups = page.locator('main h2 a')
    expect(groups).to_have_text(['About Pony', 'Code', 'Compiling', 'Ecosystem', 'Runtime'])
    expect(page.locator('main li a')).to_have_count(15)
    expect(page.locator('main li a').last).to_have_attribute('href', '/faq/runtime/#file-io-blocking')
    expect(page.locator('main a[href="/learn/getting-help/"]')).to_be_visible()
    page.get_by_text('Does Pony have green threads?', exact=True).click()
    expect(page).to_have_url(BASE + '/faq/runtime/#green-threads')
    expect(page.locator('#green-threads')).to_be_in_viewport()
    page.goto(BASE + '/discover/what-makes-pony-different/compatible-with-c/')
    expect(page.locator('.propOptions input').first).to_be_hidden()
    assert page.locator('.propC code').inner_text().startswith('#include <stdint.h>\n\nint32_t')
    page.goto(BASE + '/use/')
    expect(page.locator('.quickCommand button')).to_be_hidden()
    page.get_by_role("navigation", name="Main").get_by_text("Learn").click()
    page.get_by_text("Browse the tutorial").click()
    expect(page).to_have_url(BASE + "/learn/tutorial/")
    page.get_by_text("Start the tutorial").click()
    expect(page).to_have_url(BASE + "/learn/tutorial/introduction/")
    page.goto(BASE + "/blog/archive/")
    assert page.locator("#archive li:visible").count() > 400
    print("Checked static pages and navigation without JavaScript")
    page = browser.new_page(color_scheme="light")
    page.add_init_script("""
        Object.defineProperty(window, 'localStorage', {
          get() { throw new DOMException('Storage blocked', 'SecurityError') }
        })
    """)
    page.goto(BASE)
    page.get_by_label("Color theme").select_option("dark")
    expect(page.locator("html")).to_have_css("color-scheme", "dark")
    page.route("**/pagefind/pagefind.js", lambda route: route.abort())
    page.get_by_role("button", name="Search").click()
    page.get_by_role("searchbox").fill("Pony")
    expect(page.locator("dialog [role=status]")).to_have_text("Search is unavailable.")
    print("Checked unavailable storage and search")
    page = browser.new_page()
    check_overlap(page)
    print("Checked overlapping Pagefind requests")
    check_early_search(browser.new_page())
    print("Checked search opened during page load")
    browser.close()
