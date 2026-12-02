/**
 * A Metalsmith plugin to merge markdown partials into main markdown files.
 *
 * @module metalsmith-markdown-partials
 */

/**
 * @typedef {Object} Options
 * @property {String} libraryPath - Path to the markdown partials library (defaults to './src/content/md-library/')
 * @property {String} fileSuffix - File suffix for markdown files (defaults to '.md')
 */

// Define debug namespace at the top of the file
const debugNs = 'metalsmith-markdown-partials';

/** @type {Options} */
const defaults = {
  libraryPath: './src/content/md-library/',
  fileSuffix: '.md'
};

/**
 * Normalize plugin options by merging with defaults
 * @param {Options} [options] - User provided options
 * @returns {Options} Normalized options
 */
function normalizeOptions(options) {
  return { ...defaults, ...(options || {}) };
}

/**
 * Get the name of the partials directory from the libraryPath option
 * @param {String} libraryPath - The libraryPath option
 * @returns {String} The last path segment
 */
function getLibraryName(libraryPath) {
  const segments = String(libraryPath).split(/[\\/]/).filter(Boolean);
  const name = segments[segments.length - 1];
  if (!name || name === '.' || name === '..') {
    throw new Error(`metalsmith-markdown-partials: libraryPath "${libraryPath}" does not name a directory`);
  }
  return name;
}

/**
 * Extract markdown partials from files and prepare them for insertion
 *
 * @param {Object} files - The metalsmith file object
 * @param {Options} options - Plugin options
 * @param {Function} debug - Debug function
 * @returns {Array} Array with all markdown include objects
 */
function getMarkdownIncludes(files, options, debug) {
  const markdownIncludes = [];

  // Only the last segment of libraryPath is used: it is the name of the
  // partials directory inside the Metalsmith source directory, and therefore
  // the prefix of the partials' keys in the files object. A trailing slash is
  // optional.
  const libraryName = getLibraryName(options.libraryPath);
  const libraryPrefix = `${libraryName}/`;

  debug('Processing markdown files with libraryName: %s', libraryName);

  // Regex for matching include markers
  const markerRegex = /\{#md\s*".+?"\s*#\}/g;
  const markerStart = '{#md';
  const markerEnd = '#}';

  // Set to track already processed partials to prevent duplicates
  const processedPartials = new Set();

  Object.keys(files).forEach((file) => {
    /*
     * checks if string 'file' ends with options.fileSuffix
     * when metalsmith-in-place or metalsmith-layouts are used
     * the suffix depends on what templating language is used
     * for example with Nunjucks it would be .md.njk
     *
     * Also check that file does NOT start with libraryName as
     * the markdown partials library is also located in the content folder
     */
    if (file.endsWith(options.fileSuffix) && !file.startsWith(libraryPrefix)) {
      // Guard against files whose contents are missing or not a Buffer
      if (!Buffer.isBuffer(files[file].contents)) {
        return;
      }

      const str = files[file].contents.toString();

      // Check if markers are present
      const matches = str.match(markerRegex);
      if (!matches) {
        return;
      }

      debug('Found %d markdown partials in %s', matches.length, file);

      // Process each marker in the file
      matches.forEach((marker) => {
        // Extract the filename from the marker
        const markerFileName = marker.replaceAll(' ', '').replace(`${markerStart}"`, '').replace(`"${markerEnd}`, '');
        const partialKey = `${libraryPrefix}${markerFileName}`;

        // Check if partial file exists
        if (!files[partialKey]) {
          debug('Warning: Partial file not found: %s', partialKey);
          return;
        }

        // Skip if we've already processed this exact marker+file combination
        const combinedKey = `${file}:${marker}`;
        if (processedPartials.has(combinedKey)) {
          return;
        }

        processedPartials.add(combinedKey);

        // Get the replacement content
        const replacementString = files[partialKey].contents.toString();

        markdownIncludes.push({
          marker,
          markerReplacement: replacementString,
          file
        });
      });
    }
  });

  // Remove markdown-partials from metalsmith build process
  Object.keys(files).forEach((file) => {
    if (file.startsWith(libraryPrefix)) {
      delete files[file];
    }
  });

  debug('Processed %d markdown includes', markdownIncludes.length);
  return markdownIncludes;
}

/**
 * Replace markers with their markdown replacement strings
 *
 * @param {Object} files - The metalsmith file object
 * @param {Array} markdownIncludes - Array with all markdown include objects
 * @param {Function} debug - Debug function
 * @return {void}
 */
function resolveMarkdownIncludes(files, markdownIncludes, debug) {
  // replace all markers with their markdown replacements
  markdownIncludes.forEach((markdownInclude) => {
    const fileData = files[markdownInclude.file];

    // Replace every occurrence of the marker, so a partial included more than
    // once on a page is inserted each time. The replacement is a function on
    // purpose: a replacement string would have its `$` sequences ($$, $&, $1)
    // interpreted, corrupting any partial that contains a dollar sign.
    const contents = fileData.contents.toString();
    fileData.contents = Buffer.from(
      contents.replaceAll(markdownInclude.marker, () => markdownInclude.markerReplacement)
    );
    debug('Replaced marker in %s', markdownInclude.file);
  });
}

/**
 * A Metalsmith plugin to merge markdown partials into main markdown file
 *
 * A marker of the form {#md "<file name>.md" #} indicates where the partial
 * must be inserted and also provides the file name of the replacement markdown.
 *
 * @param {Options} [options] - Plugin options
 * @returns {import('metalsmith').Plugin} Metalsmith plugin function
 * @example
 * // In your metalsmith build:
 * .use(markdownPartials({
 *   libraryPath: './src/content/md-partials/',
 *   fileSuffix: '.md.njk'
 * }))
 */
function initMarkdownPartials(options) {
  options = normalizeOptions(options);

  return function markdownPartials(files, metalsmith, done) {
    const debug = metalsmith.debug(debugNs);
    debug('Running with options: %o', options);

    try {
      // Get all markdown includes
      const markdownIncludes = getMarkdownIncludes(files, options, debug);

      // Replace include markers with their respective replacement
      if (markdownIncludes.length) {
        resolveMarkdownIncludes(files, markdownIncludes, debug);
      }

      setImmediate(done);
    } catch (err) {
      debug('Error processing markdown partials: %s', err.message);
      setImmediate(() => done(err));
    }
  };
}

// ESM export
export default initMarkdownPartials;
