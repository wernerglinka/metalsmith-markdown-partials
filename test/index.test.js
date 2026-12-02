import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import Metalsmith from 'metalsmith';

// Import the plugin directly from src for accurate coverage
import plugin from '../src/index.js';

// Get current directory and setup path utilities
const __dirname = dirname(fileURLToPath(import.meta.url));
const fixture = resolve.bind(resolve, __dirname, 'fixtures');

function file(_path) {
  return readFileSync(fixture(_path), 'utf8');
}

describe('metalsmith-markdown-partials', () => {
  // Verify ESM module loading
  it('should be importable as an ES module', () => {
    assert.strictEqual(typeof plugin, 'function', 'Plugin should be a function when imported with ESM');
    assert.strictEqual(typeof plugin(), 'function', 'Plugin should return a function when called');
  });

  it('should replace marker with markdown partial', (_t, done) => {
    Metalsmith(fixture())
      .use(
        plugin({
          libraryPath: join(fixture(), '/src/md-partials/'),
          fileSuffix: '.md'
        })
      )
      .build((err) => {
        if (err) {
          return done(err);
        }
        assert.strictEqual(
          file('build/markdown.md').trim(),
          file('expected/final-markdown.md').trim(),
          'Content should match expected output'
        );
        done();
      });
  });

  it('should replace markers in in-memory files using a real Metalsmith instance', (_t, done) => {
    const files = {
      'test.md': {
        contents: Buffer.from('Test content {#md "partial.md" #} more content')
      },
      'md-partials/partial.md': {
        contents: Buffer.from('Partial content')
      }
    };

    const pluginInstance = plugin({
      libraryPath: './md-partials/',
      fileSuffix: '.md'
    });

    pluginInstance(files, Metalsmith(fixture()), (err) => {
      assert.strictEqual(err, undefined, 'No error should occur');
      assert.strictEqual(
        files['test.md'].contents.toString(),
        'Test content Partial content more content',
        'Marker should be replaced with the partial content'
      );
      done();
    });
  });

  /**
   * Run the plugin over in-memory files with a real Metalsmith instance.
   * @param {Object} files - Files object
   * @param {Object} [options] - Plugin options
   * @returns {Promise<Object>} The files object after the run
   */
  function run(files, options = { libraryPath: './md-partials/' }) {
    return new Promise((resolvePromise, reject) => {
      plugin(options)(files, Metalsmith(fixture()), (err) => (err ? reject(err) : resolvePromise(files)));
    });
  }

  const page = (text) => ({ contents: Buffer.from(text) });

  it('should insert a partial every time its marker appears on a page', async () => {
    const files = await run({
      'test.md': page('{#md "partial.md" #} and again {#md "partial.md" #}'),
      'md-partials/partial.md': page('P')
    });
    assert.strictEqual(files['test.md'].contents.toString(), 'P and again P');
  });

  it('should insert a partial containing dollar sequences unchanged', async () => {
    const partial = "costs $$5, matches $& and $1 and $'";
    const files = await run({
      'test.md': page('before {#md "partial.md" #} after'),
      'md-partials/partial.md': page(partial)
    });
    assert.strictEqual(files['test.md'].contents.toString(), `before ${partial} after`);
  });

  it('should accept libraryPath with or without a trailing slash', async () => {
    for (const libraryPath of ['./md-partials/', './md-partials', 'md-partials', './src/content/md-partials/']) {
      const files = await run(
        { 'test.md': page('{#md "partial.md" #}'), 'md-partials/partial.md': page('P') },
        { libraryPath }
      );
      assert.strictEqual(files['test.md'].contents.toString(), 'P', libraryPath);
      assert.strictEqual(files['md-partials/partial.md'], undefined, 'partials are removed from the build');
    }
  });

  it('should only treat the library directory itself as the library', async () => {
    const files = await run({
      'md-partials-guide.md': page('{#md "partial.md" #}'),
      'md-partials/partial.md': page('P')
    });
    assert.strictEqual(
      files['md-partials-guide.md'].contents.toString(),
      'P',
      'a page sharing the name prefix is processed and kept'
    );
  });

  it('should fail the build when libraryPath names no directory', async () => {
    await assert.rejects(run({ 'test.md': page('x') }, { libraryPath: './' }), /does not name a directory/);
  });

  it('should leave the marker in place when the partial does not exist', async () => {
    const files = await run({ 'test.md': page('a {#md "missing.md" #} b') });
    assert.strictEqual(files['test.md'].contents.toString(), 'a {#md "missing.md" #} b');
  });

  it('should handle files without markers correctly', (_t, done) => {
    const files = {
      'test.md': {
        contents: Buffer.from('Test content without any markers')
      },
      'md-partials/partial.md': {
        contents: Buffer.from('Partial content')
      }
    };

    const pluginInstance = plugin({
      libraryPath: './md-partials/',
      fileSuffix: '.md'
    });

    pluginInstance(files, Metalsmith(fixture()), (err) => {
      assert.strictEqual(err, undefined, 'No error should occur when no markers are present');
      // Content should remain unchanged
      assert.strictEqual(
        files['test.md'].contents.toString(),
        'Test content without any markers',
        'Content should remain unchanged'
      );
      done();
    });
  });
});
