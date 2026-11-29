// Saving text as a file, as app code: the export functions only make the text.

/** Offers `text` as a file named `name` (a download, in the browser). */
export function download(text: string, name: string, type: string) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
}
