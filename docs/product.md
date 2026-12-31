# Using Lemon

## Edit a screenshot

Open **Studio** from the home page or your library. The starter image is a [historical postcard](postcards.md). Choose **Open image**, paste a screenshot or drop a file. Signed-in users can also choose **From library** or **Open in Studio** from a file’s menu.

1. Choose a background, aspect ratio, padding, corners and shadow. **Remove frame** keeps the source proportions and removes extra padding, rounding and shadow.
2. Use **Arrow** or **Pen** to point something out. Choose **Pin** to number steps. For **Text**, type the label and click where it should go.
3. Drag **Cover** over sensitive details. Check the finished PNG before sharing. The blocks are opaque and flattened into the export. Editing an existing upload leaves the original and its visibility unchanged.
4. Choose **Copy** or **Download PNG**. Clipboard access depends on your browser. With an account, **Save private copy** adds the finished PNG to your library.

Local input stays in the browser. Download or save before leaving the page. Studio accepts PNG, JPEG, WebP, GIF, BMP and AVIF supported by your browser. Local files can be up to 32 MiB. Animated files become a still image. The output fits within 4096 pixels per side and approximately 10 megapixels. The export dimensions appear below the frame controls.

| In Studio                                          | Shortcut                                |
| -------------------------------------------------- | --------------------------------------- |
| Undo / redo an annotation                          | Ctrl or ⌘ + Z / Shift + Ctrl or ⌘ + Z   |
| Move the keyboard cursor after focusing the canvas | Arrow keys, with Shift for larger steps |
| Place a pin or label, start or finish a stroke     | Enter or Space                          |
| Cancel a keyboard stroke                           | Escape                                  |

## Organize your library

Choose **Upload**, drag files onto the library or paste a screenshot. Review the visibility before confirming. A batch can contain ten files of up to 4.5 MiB each. A hosting provider may impose a lower request limit. Retry failed entries in the same dialog to keep completed uploads.

Use **ShareX settings** for new upload defaults and configuration. Browser uploads and Studio saves work with your session and leave the ShareX key alone.

- Press **/** or **Ctrl/⌘ + K** to search, then Enter. Search covers filenames, private notes and tags.
- Use the star to pin a favorite. Open **Notes & tags** from the file menu to add a private note and up to ten comma-separated tags.
- Combine file type and visibility filters with the sort order. **Select** works on the current page of up to 24 files.
- Select files to star them together, create a collection, add to an existing one or download a ZIP. ZIP downloads contain the original files. Duplicate names receive a numeric suffix.
- Open **My profile → View as visitor** to check the public view before copying your profile link.

## Share a collection

Use the plus beside **Collections** or choose **Add to collection** from a file or selection. A collection can hold 500 files. The same file can belong to several collections.

**Share → Create link** requires at least one public file. Anyone with the link can see the collection name, description and current public files. Adding a public file to the collection or making a member public updates this view. Visitors can preview, select, copy links and download files without an account. ZIP downloads cover one page or the current selection. Notes, tags, stars and private members stay out of this view.

| Action                 | Result                                                                                  |
| ---------------------- | --------------------------------------------------------------------------------------- |
| Remove from collection | Keeps the file in your library and any other collections.                               |
| Disable link           | Retires that collection URL. Sharing again creates a new one.                           |
| Delete collection      | Removes the collection and its link. Keeps every file.                                  |
| Make private           | Hides the file from visitors on your profile, individual file page and all collections. |
| Delete file            | Permanently removes the file and its membership in collections.                         |

Disabling a collection link leaves individual public file URLs active. Previously downloaded copies remain with their recipients. Files from an older public Blob store may need [migration](upgrade.md) before they can be made private.
