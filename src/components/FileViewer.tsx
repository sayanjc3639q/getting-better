import React from "react";
import { File as FileIcon, Music } from "lucide-react";

export interface OpenedFileData {
  name: string;
  path: string;
  kind: "image" | "video" | "audio" | "pdf" | "text" | "binary";
  url?: string;
  text?: string;
  size: number;
  mime: string;
  lastModified?: number;
}

interface FileViewerProps {
  file?: OpenedFileData;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const FileViewer: React.FC<FileViewerProps> = ({ file }) => {
  const [imgDims, setImgDims] = React.useState<{ w: number; h: number } | null>(null);

  React.useEffect(() => {
    setImgDims(null);
  }, [file?.name, file?.url]);

  if (!file) {
    return (
      <div className="view-container">
        <div className="panel empty-state">
          File session expired. Use File &gt; Open... (Ctrl+O) to open a file.
        </div>
      </div>
    );
  }

  return (
    <div className="file-viewer-container">
      {file.kind === "image" && file.url && (
        <div className="file-image-layout">
          <div className="file-image-stage">
            <img
              src={file.url}
              alt={file.name}
              className="file-preview-img-fit"
              onLoad={(e) => {
                const img = e.currentTarget;
                setImgDims({ w: img.naturalWidth, h: img.naturalHeight });
              }}
            />
          </div>
          <aside className="panel file-image-details">
            <h2>Image Details</h2>
            <div className="detail-list">
              <div className="detail-row">
                <span className="muted-text">Name</span>
                <span>{file.name}</span>
              </div>
              <div className="detail-row">
                <span className="muted-text">Dimensions</span>
                <span>{imgDims ? `${imgDims.w} × ${imgDims.h} px` : "Loading..."}</span>
              </div>
              <div className="detail-row">
                <span className="muted-text">Size</span>
                <span>{formatBytes(file.size)}</span>
              </div>
              <div className="detail-row">
                <span className="muted-text">Type</span>
                <span>{file.mime || "image"}</span>
              </div>
              {file.lastModified && (
                <div className="detail-row">
                  <span className="muted-text">Modified</span>
                  <span>{new Date(file.lastModified).toLocaleString()}</span>
                </div>
              )}
              <div className="detail-row">
                <span className="muted-text">Path</span>
                <span className="mono-path">{file.path}</span>
              </div>
            </div>
          </aside>
        </div>
      )}

      {file.kind === "video" && file.url && (
        <div className="panel file-media-box">
          <video src={file.url} controls className="file-preview-video" />
        </div>
      )}

      {file.kind === "audio" && file.url && (
        <div className="panel file-audio-box">
          <Music size={32} className="accent-text" />
          <div className="row-title">{file.name}</div>
          <audio src={file.url} controls className="file-preview-audio" />
        </div>
      )}

      {file.kind === "pdf" && file.url && (
        <div className="panel file-pdf-box">
          <iframe src={file.url} title={file.name} className="file-preview-pdf" />
        </div>
      )}

      {file.kind === "text" && (
        <div className="panel file-code-box">
          <pre className="file-code-pre">
            <code>{file.text ?? ""}</code>
          </pre>
        </div>
      )}

      {file.kind === "binary" && (
        <div className="panel file-audio-box">
          <FileIcon size={32} className="muted-icon" />
          <div>
            Preview not available for this binary format ({file.mime || "unknown"}).
          </div>
        </div>
      )}
    </div>
  );
};
