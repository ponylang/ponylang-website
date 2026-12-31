# Documentation Generation

pony-doc generates API documentation for Pony modules. It is part of the [ponylang/ponyc](https://github.com/ponylang/ponyc) repository, built alongside the compiler, and distributed with it. Installing ponyc from source or via ponyup will include pony-doc.

The default backend produces a complete [MkDocs](https://www.mkdocs.org/) site with the [Material](https://squidfunk.github.io/mkdocs-material/) theme, including type pages, method signatures, docstrings, and source code browsing. You can also generate a [Starlight](https://starlight.astro.build/) site for Astro. The Info backend produces a single `.info` file readable by any GNU Info viewer.

## Usage

```bash
# Generate docs for the current directory
pony-doc

# Generate docs for a specific module
pony-doc path/to/my-module

# Write output to a specific directory
pony-doc -o docs path/to/my-module

# Include private types and methods
pony-doc --include-private

# Print version
pony-doc --version
```

pony-doc compiles the module through the type-checking pass, extracts type information from the AST, and writes the output in the selected format. The default backend is `mkdocs`.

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

### Starlight

Run `pony-doc --backend starlight` to generate an Astro project in `<module>-starlight/`. You can browse types by module, search the documentation, and follow a source link to the line that declares a method.

You need Node.js 22.23.4 or later and npm to build or preview the site. For example, if your module is in a directory named `my-module`, run these commands from its parent directory.

```bash
pony-doc --backend starlight my-module
cd my-module-starlight
npm install
npm run dev
```

Open the local URL that Astro prints. The development server does not support search. To try search locally, run `npm run build` and then `npm run preview` from `my-module-starlight/`.

To publish the site, run `npm run build` and upload the contents of `dist/`.

The source pages show entire files. They can include private declarations even if you omit `--include-private`.

### Info

The Info backend writes a single `<module>.info` file into the output directory. The output includes cross-reference links between types, the same type and method information as the MkDocs backend, and a tag table for navigation.

## Using with Corral

For projects that use [corral](https://github.com/ponylang/corral) for dependency management, run pony-doc through `corral run` so that dependencies are on the module search path:

```bash
corral run -- pony-doc
```
