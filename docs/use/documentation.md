# Documentation Generation

pony-doc generates API documentation for Pony modules. It is part of the [ponylang/ponyc](https://github.com/ponylang/ponyc) repository, built alongside the compiler, and distributed with it. Installing ponyc from source or via ponyup will include pony-doc.

The default backend produces a complete [MkDocs](https://www.mkdocs.org/) site with the [Material](https://squidfunk.github.io/mkdocs-material/) theme, including type pages, method signatures, docstrings, and source code browsing. An Info backend produces a single `.info` file readable by any GNU Info viewer.

## Usage

pony-doc runs the compiler through the traits pass, extracts type information, and writes the output in the selected format. The default backend is `mkdocs`.

```bash
# Generate docs for the current directory
pony-doc

# Generate docs for a specific module
pony-doc path/to/my-module

# Write output to a specific directory
pony-doc -o docs path/to/my-module

# Include private types and methods
pony-doc --include-private

# Check links in published docstrings
pony-doc --strict-links path/to/my-module

# Print version
pony-doc --version
```

### Check links in docstrings

Suppose you rename `Apple` to `RedApple` in the `fruit` module. A docstring still says `[an apple](fruit-Apple.md)`. By default, readers see the words “an apple” as plain text because the page no longer exists.

To catch mistakes like this before you publish, run this command from the directory that contains `fruit`. Choose a fresh output directory. Use `--external omit` to skip the docstrings of external modules. Links to those modules in your own docstrings will have no destination.

```bash
pony-doc --strict-links --external omit -o checked fruit
```

If a link has no destination, pony-doc reports the module or declaration that contains the link and the missing destination. It stops before it writes any pages.

The check covers simple inline Markdown links in the docstrings you publish, including those of imported modules if you include their pages. It checks module indexes like `fruit--index.md` even if the compiler didn't load `fruit`. It checks type pages like `fruit-Apple.md` only for modules the compiler loaded. It doesn't check heading IDs or fetch URLs. A type hidden with `\nodoc\` still appears as text in a signature. That doesn't cause an error.

## Output

### MkDocs (default)

The MkDocs backend writes a directory named `<module>-docs/` inside the output directory (current directory by default). The generated site includes:

- A home page listing all modules
- A page per module with its public (and optionally private) types
- A page per type with constructors, fields, methods, parameters, and return types
- Source code pages with line-numbered Pony source
- Cross-reference links between types

By default, only public types and methods are included. Use `--include-private` to include private types and methods as well.

To view the output locally:

```bash
pip install mkdocs-material
cd <module>-docs
mkdocs serve
```

Then open `http://127.0.0.1:8000` in a browser.

### Info

The Info backend writes a single `<module>.info` file into the output directory. The output includes cross-reference links between types, the same type and method information as the MkDocs backend, and a tag table for navigation.

## Using with Corral

For projects that use [corral](https://github.com/ponylang/corral) for dependency management, run pony-doc through `corral run` so that dependencies are on the module search path:

```bash
corral run -- pony-doc
```
