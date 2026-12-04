// Lets `node --test` load the site's TypeScript modules, which import each
// other without file extensions (Next.js style). Adds ".ts" to relative
// specifiers that have none. Test-only; not used by the site.
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (/^\.\.?\//.test(specifier) && !/\.[cm]?[jt]sx?$|\.json$/.test(specifier)) {
      try {
        return next(`${specifier}.ts`, context);
      } catch {
        /* fall through */
      }
    }
    return next(specifier, context);
  },
});
