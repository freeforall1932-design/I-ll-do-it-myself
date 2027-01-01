/* Force-included into the Windows build only (see .github/workflows/shotgun-runtime.yml).
 * MinGW's mkdir() takes one argument; the runtime calls it POSIX-style with a mode.
 * Include the MinGW headers first (their prototypes keep the one-argument form), then
 * map the two-argument call to _mkdir. */
#include <direct.h>
#include <sys/stat.h>
#include <stdlib.h>
#define mkdir(p, m) _mkdir(p)
