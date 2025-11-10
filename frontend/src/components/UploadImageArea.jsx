import React from "react";

function UploadImageArea({ handleUploadImage }) {
  const [imagePreview, setImagePreview] = React.useState(null);
  const fileInputRef = React.createRef();
  const dialogRef = React.createRef();
  const [title, setTitle] = React.useState("");

  const handlePaste = (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (const item of items) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (!file) return;
        const url = URL.createObjectURL(file);
        setImagePreview(url);
      }
    }
  };

  React.useEffect(() => {
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setImagePreview(url);
  };

  const handleSubmit = () => {
    handleUploadImage({ file: fileInputRef.current.files[0], title });
  };

  return (
    <dialog id="upload-image-area" ref={dialogRef} className="modal">
      <div className="modal-box flex flex-col items-center gap-3">
        <h3 className="font-bold text-lg mb-3">Upload Gambar Disini</h3>

        {/* Dropzone / paste area */}
        <div
          className="w-full h-48 border-2 border-dashed border-gray-400 rounded-xl flex items-center justify-center text-gray-500 hover:border-blue-400 transition cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
        >
          {imagePreview ? (
            <img
              src={imagePreview}
              alt="preview"
              className="max-h-44 rounded-lg object-contain"
            />
          ) : (
            <p className="text-center">
              Klik untuk pilih gambar
              <br />
              atau tekan <b>Ctrl + V</b> untuk paste
            </p>
          )}
        </div>

        <input
          type="text"
          placeholder="Title Image"
          onChange={(e) => setTitle(e.target.value)}
          value={title}
          className="input input-bordered w-full "
        />

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />

        <div className="modal-action">
          <button
            type="button"
            disabled={!imagePreview || !title}
            className="btn text-white btn-success"
            onClick={() => {
              handleSubmit();
              setImagePreview(null);
              dialogRef.current?.close();
              setTitle("");
            }}
          >
            Upload
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => {
              setImagePreview(null);
              dialogRef.current?.close();
              setTitle("");
            }}
          >
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
}

export default UploadImageArea;
