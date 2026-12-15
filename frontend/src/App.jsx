import { useEffect, useRef, useState } from "react";
import {
  Upload,
  FileText,
  RefreshCw,
  Cloud,
  CheckCircle2,
  Clock,
  AlertCircle,
  ArrowRight,
  X,
  HardDrive,
  FolderOpen,
  Globe,
  Search,
  ArrowUpRight
} from "lucide-react";

import "./App.css";

const API = import.meta.env.VITE_API_URL;

function App() {
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("ALL");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [message, setMessage] = useState({ text: "", isError: false });

  const fileInputRef = useRef(null);

  const fetchFiles = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API}/api/files`);

      if (!response.ok) {
        throw new Error("Unable to reach S3 backend server");
      }

      const data = await response.json();
      setFiles(data);
    } catch (error) {
      setMessage({ text: error.message, isError: true });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, []);

  const clearSelection = () => {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setMessage({ text: "Please choose a file first", isError: true });
      return;
    }

    try {
      setUploading(true);
      setMessage({ text: "", isError: false });

      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch(`${API}/api/files/upload`, {
        method: "POST",
        body: formData
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Upload failed");
      }

      setMessage({
        text: `Uploaded "${selectedFile.name}" to Mumbai S3. Cross-region sync initiated.`,
        isError: false
      });

      clearSelection();
      await fetchFiles();
    } catch (error) {
      setMessage({ text: error.message, isError: true });
    } finally {
      setUploading(false);
    }
  };

  const handleView = async (key) => {
    try {
      const response = await fetch(
        `${API}/api/files/view?key=${encodeURIComponent(key)}`
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to open file");
      }

      window.open(result.url, "_blank", "noopener,noreferrer");
    } catch (error) {
      setMessage({ text: error.message, isError: true });
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const getStatus = (status) => {
    if (status === "COMPLETED") {
      return (
        <span className="ios-pill completed">
          <CheckCircle2 size={13} /> Replicated
        </span>
      );
    }
    if (status === "PENDING") {
      return (
        <span className="ios-pill pending">
          <Clock size={13} /> Syncing
        </span>
      );
    }
    if (status === "FAILED") {
      return (
        <span className="ios-pill failed">
          <AlertCircle size={13} /> Failed
        </span>
      );
    }
    return (
      <span className="ios-pill unknown">
        <Clock size={13} /> Checking
      </span>
    );
  };

  const formatSize = (bytes) => {
    if (!bytes && bytes !== 0) return "—";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const totalBytes = files.reduce((sum, f) => sum + (f.size || 0), 0);
  const replicatedCount = files.filter(
    (f) => f.replicationStatus === "COMPLETED"
  ).length;
  const syncRate =
    files.length > 0 ? Math.round((replicatedCount / files.length) * 100) : 0;

  const filteredFiles = files.filter((file) => {
    const matchesSearch = file.key
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    if (activeTab === "REPLICATED") {
      return matchesSearch && file.replicationStatus === "COMPLETED";
    }
    if (activeTab === "PENDING") {
      return matchesSearch && file.replicationStatus !== "COMPLETED";
    }
    return matchesSearch;
  });

  return (
    <div className="ios-backdrop">
      {/* Frosted Glass Top Navigation */}
      <nav className="ios-navbar">
        <div className="navbar-inner">
          <div className="app-identity">
            <div className="squircle-icon">
              <Cloud size={21} strokeWidth={2.2} />
            </div>
            <div>
              <h1>CloudVault</h1>
              <span>iCloud-Style S3 Replication</span>
            </div>
          </div>

          <div className="dynamic-pill">
            <span className="live-indicator" />
            <span className="pill-region">
              Mumbai <span className="pill-code">ap-south-1</span>
            </span>
            <ArrowRight size={13} color="#8FE3CF" />
            <span className="pill-region">
              US East <span className="pill-code">us-east-1</span>
            </span>
          </div>

          <button
            className="ios-sync-btn"
            onClick={fetchFiles}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? "spin" : ""} />
            {loading ? "Syncing" : "Refresh"}
          </button>
        </div>
      </nav>

      <main className="ios-container">
        <header className="large-header">
          <h2>iCloud S3 Drive</h2>
          <p>
            Seamless object storage in Mumbai with instant cross-region backup to US East.
          </p>
        </header>

        {/* iOS Home Screen Widgets */}
        <section className="widget-row">
          <div className="ios-widget">
            <div className="widget-top">
              <span className="widget-title">Stored Files</span>
              <div className="widget-badge">
                <FolderOpen size={17} />
              </div>
            </div>
            <div>
              <div className="widget-number">{files.length}</div>
              <div className="widget-sub">Primary bucket: ap-south-1</div>
            </div>
          </div>

          <div className="ios-widget">
            <div className="widget-top">
              <span className="widget-title">Storage Footprint</span>
              <div className="widget-badge">
                <HardDrive size={17} />
              </div>
            </div>
            <div>
              <div className="widget-number">{formatSize(totalBytes)}</div>
              <div className="widget-sub">Total S3 object size</div>
            </div>
          </div>

          <div className="ios-widget">
            <div className="widget-top">
              <span className="widget-title">Replication Health</span>
              <div className="widget-badge">
                <Globe size={17} />
              </div>
            </div>
            <div>
              <div className="widget-number">{syncRate}%</div>
              <div className="widget-sub">
                {replicatedCount} of {files.length} synced to US East
              </div>
            </div>
          </div>
        </section>

        {/* iOS Notification Banner */}
        {message.text && (
          <div className={`ios-banner ${message.isError ? "error" : ""}`}>
            <div className="banner-left">
              {message.isError ? (
                <AlertCircle size={18} />
              ) : (
                <CheckCircle2 size={18} color="#116454" />
              )}
              <span>{message.text}</span>
            </div>
            <button
              type="button"
              className="close-circle"
              onClick={() => setMessage({ text: "", isError: false })}
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Bento Workspace */}
        <div className="bento-layout">
          {/* AirDrop-style Upload Sheet */}
          <aside className="glass-sheet airdrop-sheet">
            <h3 className="sheet-heading">Quick Drop</h3>
            <p className="sheet-caption">
              Drop any file to send it to S3 Mumbai
            </p>

            <div
              className={`airdrop-zone ${isDragging ? "active" : ""}`}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
            >
              <div className="airdrop-ring">
                <Upload size={24} strokeWidth={2.1} />
              </div>
              <h4>Choose or Drop File</h4>
              <p>Tap to browse your device</p>

              <input
                ref={fileInputRef}
                id="fileInput"
                type="file"
                className="hidden-input"
                onChange={(e) => setSelectedFile(e.target.files[0] || null)}
              />
            </div>

            {selectedFile && (
              <div className="staged-card">
                <div className="staged-info">
                  <div className="staged-thumb">
                    <FileText size={17} />
                  </div>
                  <div>
                    <strong>{selectedFile.name}</strong>
                    <span>{formatSize(selectedFile.size)}</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="close-circle"
                  onClick={clearSelection}
                  title="Clear selection"
                >
                  <X size={14} />
                </button>
              </div>
            )}

            <button
              className="ios-primary-btn"
              onClick={handleUpload}
              disabled={uploading || !selectedFile}
            >
              <Upload size={17} />
              {uploading ? "Uploading..." : "Upload to CloudVault"}
            </button>
          </aside>

          {/* iOS Files App List */}
          <section className="glass-sheet">
            <div className="files-toolbar">
              <div className="toolbar-top">
                <div>
                  <h3 className="sheet-heading">Recents & Bucket Files</h3>
                  <p className="sheet-caption" style={{ marginBottom: 0 }}>
                    Tap Open to launch a secure S3 preview link
                  </p>
                </div>

                <div className="spotlight-search">
                  <Search size={14} />
                  <input
                    type="text"
                    placeholder="Search files"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>

              {/* Segmented Filter Control */}
              <div className="segmented-control">
                <button
                  type="button"
                  className={`segment-btn ${activeTab === "ALL" ? "active" : ""}`}
                  onClick={() => setActiveTab("ALL")}
                >
                  All ({files.length})
                </button>
                <button
                  type="button"
                  className={`segment-btn ${activeTab === "REPLICATED" ? "active" : ""}`}
                  onClick={() => setActiveTab("REPLICATED")}
                >
                  Replicated ({replicatedCount})
                </button>
                <button
                  type="button"
                  className={`segment-btn ${activeTab === "PENDING" ? "active" : ""}`}
                  onClick={() => setActiveTab("PENDING")}
                >
                  Pending ({files.length - replicatedCount})
                </button>
              </div>
            </div>

            {loading && files.length === 0 ? (
              <div className="ios-empty">
                <p>Loading your S3 drive...</p>
              </div>
            ) : filteredFiles.length === 0 ? (
              <div className="ios-empty">
                <div className="empty-squircle">
                  <FileText size={26} />
                </div>
                <h4>
                  {files.length === 0 ? "No Files Yet" : "No Matching Files"}
                </h4>
                <p>
                  {files.length === 0
                    ? "Use Quick Drop to upload your first file to S3."
                    : "Adjust your search or filter tab to view files."}
                </p>
              </div>
            ) : (
              <div className="ios-list">
                {filteredFiles.map((file) => (
                  <div className="ios-row" key={file.key}>
                    <div className="row-main">
                      <div className="doc-squircle">
                        <FileText size={19} />
                      </div>
                      <div className="doc-details">
                        <div className="doc-name">{file.key}</div>
                        <div className="doc-meta">
                          {formatSize(file.size)} • S3 Object
                        </div>
                      </div>
                    </div>

                    <div className="row-right">
                      {getStatus(file.replicationStatus)}
                      <button
                        className="ios-open-btn"
                        onClick={() => handleView(file.key)}
                      >
                        Open
                        <ArrowUpRight size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <footer className="ios-footer">
          CloudVault • Powered by Amazon S3 Cross-Region Replication
        </footer>
      </main>
    </div>
  );
}

export default App;