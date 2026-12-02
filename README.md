# metalsmith-markdown-partials

A Metalsmith plugin that enables the use of Markdown partials.

[![metalsmith: plugin][metalsmith-badge]][metalsmith-url]
[![npm: version][npm-badge]][npm-url]
[![license: MIT][license-badge]][license-url]
[![coverage][coverage-badge]][coverage-url]
[![ESM][modules-badge]][npm-url]

Markdown fragments are inserted into the contents of a page markdown file by replacing an include marker with markdown partials. This allows for modular markdown and promotes reuse of content.

## Features

- Inserts reusable markdown partials into page markdown by replacing include markers
- **ESM-only**, requires Node >= 22. CommonJS projects on Node 22.12 or newer can still load it; the plugin is the `default` property of the loaded module.

## Installation

```js
$ npm install --save metalsmith-markdown-partials
```

This package is ESM-only and requires Node >= 22. CommonJS projects on Node 22.12 or newer can still load it, because Node can load ES modules from CommonJS there; the plugin is the `default` property of the loaded module.

## Usage

```js
import mdPartials from 'metalsmith-markdown-partials';

metalsmith.use(
  mdPartials({
    libraryPath: './md-library/',
    fileSuffix: '.md.njk'
  })
);
```

The plugin works on Markdown source, so it must run before the plugin that converts Markdown to HTML.

## Options

**libraryPath**

The default libraryPath is `./src/content/md-library/`.

Only the last segment of the path is used. It is the name of the partials directory, and that directory must sit at the top level of the Metalsmith source directory, because partials are read from the Metalsmith files object and not from disk. With the default, and a source directory of `./src/content`, partials live in `./src/content/md-library/`. The leading segments are not checked, so `'./md-library/'`, `'md-library'` and the default all mean the same thing. A trailing slash is optional.

Every file in that directory is removed from the build after the partials have been inserted.

```js
import mdPartials from 'metalsmith-markdown-partials';

metalsmith(import.meta.dirname).use(
  mdPartials({
    libraryPath: './md-library/'
  })
);
```

**fileSuffix**

The default fileSuffix is `.md`, but depending on which templating language is used, the suffix will have two parts. For example for Nunjucks it will be `md.njk`.

```js
import mdPartials from 'metalsmith-markdown-partials';

metalsmith.use(
  mdPartials({
    fileSuffix: '.md.njk'
  })
);
```

## How it works

### Include marker

```
{#md "<file name>.md" #}
```

### Page Markdown File

A markdown file that will be transformed into an html file via a template

### Markdown Partial

A markdown file to be inserted into a Page Markdown file

Markdown partials are located in a separate directory at the top level of the Metalsmith source directory, for example `md-library/`.

Partial markdown files have the extention `.md`. A markdown partial file does NOT have frontmatter metadata, only the markdown to be inserted into a page markdown file.

The directory name is set via the libraryPath option, see above.

A few rules:

- The marker names a file relative to the partials directory. A partial can be included any number of times, on one page or on many.
- The partial is inserted verbatim. Partials are not scanned for markers, so a partial cannot include another partial.
- If the named partial does not exist, the marker is left in the page and the build continues. The miss is reported in the debug output only, so check for leftover `{#md` text if a partial does not appear.

## Examples

**index.md**

```markdown
# This is an Example Page

Cum sociis natoque penatibus et magnis dis parturient montes, nascetur ridiculus mus. Donec id elit non mi porta gravida at eget metus. Duis mollis, est non commodo luctus, nisi erat porttitor ligula, eget lacinia odio sem nec elit.

{#md "example_partial.md" #}

Cras mattis consectetur purus sit amet fermentum. Cras justo odio, dapibus ac facilisis in, egestas eget quam. Praesent commodo cursus magna, vel scelerisque nisl consectetur et. Cum sociis natoque penatibus et magnis dis parturient montes, nascetur ridiculus mus.
```

**example_partial.md**

```markdown
## Inserted Content

Integer posuere erat a ante venenatis dapibus posuere velit aliquet. Nulla vitae elit libero, a pharetra augue.
```

**index.html**

```html
<h1>This is an Example Page</h1>

<p>
  Cum sociis natoque penatibus et magnis dis parturient montes, nascetur ridiculus mus. Donec id elit non mi porta
  gravida at eget metus. Duis mollis, est non commodo luctus, nisi erat porttitor ligula, eget lacinia odio sem nec
  elit.
</p>

<h2>Inserted Content</h2>
<p>Integer posuere erat a ante venenatis dapibus posuere velit aliquet. Nulla vitae elit libero, a pharetra augue.</p>

<p>
  Cras mattis consectetur purus sit amet fermentum. Cras justo odio, dapibus ac facilisis in, egestas eget quam.
  Praesent commodo cursus magna, vel scelerisque nisl consectetur et. Cum sociis natoque penatibus et magnis dis
  parturient montes, nascetur ridiculus mus.
</p>
```

## Debug

To enable debug logs, set the `DEBUG` environment variable to `metalsmith-markdown-partials`:

Linux/Mac:

```
DEBUG=metalsmith-markdown-partials
```

Windows:

```
set "DEBUG=metalsmith-markdown-partials"
```

### CLI usage

To use this plugin with the Metalsmith CLI, add `metalsmith-markdown-partials` to the `plugins` key in your `metalsmith.json` file:

```json
{
  "plugins": [
    {
      "metalsmith-markdown-partials": {
        "libraryPath": "./md-library/",
        "fileSuffix": ".md.njk"
      }
    }
  ]
}
```

## Test Coverage

This project maintains high statement and line coverage for the source code. Coverage is measured with Node's native test runner (`node --test --experimental-test-coverage`).

## Author

[werner@glinka.co](https://github.com/wernerglinka)

## License

Code released under [the MIT license](https://github.com/wernerglinka/metalsmith-markdown-partials/blob/main/LICENSE).

[npm-badge]: https://img.shields.io/npm/v/metalsmith-markdown-partials.svg
[npm-url]: https://www.npmjs.com/package/metalsmith-markdown-partials
[metalsmith-badge]: https://img.shields.io/badge/metalsmith-plugin-green.svg?longCache=true
[metalsmith-url]: https://metalsmith.io
[license-badge]: https://img.shields.io/github/license/wernerglinka/metalsmith-markdown-partials
[license-url]: LICENSE
[coverage-badge]: https://img.shields.io/badge/test%20coverage-99%25-brightgreen
[coverage-url]: #test-coverage
[modules-badge]: https://img.shields.io/badge/module-ESM-blue
