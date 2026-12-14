# julien.studio

Static furniture portfolio served from the repository root. Open `index.html`
or run `python3 -m http.server 8000` and visit http://localhost:8000.
No build step or dependencies are required.

Hover to preview a project, click or tap to pin it, and select the image
to enlarge it. Swipe or use the left and right arrow keys to browse.
Escape closes the enlarged view or clears a pinned selection. Multiple views cycle automatically during a preview
unless reduced motion is enabled. Pin a preview to pause it or advance manually.

To add a project, pair a list button's `data-id` with the matching image
or video ID in `#preview`. Use a plain list item for projects without media.
For multiple views, list additional media IDs in the button’s `data-extra`
attribute, separated by spaces.
