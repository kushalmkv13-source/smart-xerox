import React, { useState, useMemo } from "react";
import {
  Printer, UploadCloud, FileText, Image as ImageIcon, FileSpreadsheet,
  CheckCircle2, ShieldCheck, Clock3, ArrowRight, X, Smartphone, Copy
} from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
const MAX_BYTES = 50 * 1024 * 1024;
const accepted = ".pdf,.doc,.docx,.xls,.xlsx,.csv,.jpg,.jpeg,.png,.webp";

function formatBytes(bytes) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
function fileIcon(name = "") {
  const ext = name.split(".").pop().toLowerCase();
  if (["xls", "xlsx", "csv"].includes(ext)) return <FileSpreadsheet size={20}/>;
  if (["jpg", "jpeg", "png", "webp"].includes(ext)) return <ImageIcon size={20}/>;
  return <FileText size={20}/>;
}

export default function App() {
  const [file, setFile] = useState(null);
  const [colorMode, setColorMode] = useState("bw");
  const [paperSize, setPaperSize] = useState("A4");
  const [sides, setSides] = useState("single");
  const [copies, setCopies] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [dragging, setDragging] = useState(false);

  const localPages = useMemo(() => {
    if (!file) return null;
    if (["jpg", "jpeg", "png", "webp"].includes(file.name.split(".").pop().toLowerCase())) return 1;
    return null;
  }, [file]);

  function chooseFile(next) {
    setError(""); setResult(null);
    if (!next) return;
    if (next.size > MAX_BYTES) return setError("File is larger than 50 MB. Please choose a smaller file.");
    const ext = next.name.split(".").pop().toLowerCase();
    if (!accepted.split(",").some(x => x.replace(".", "") === ext)) {
      return setError("This file type is not supported.");
    }
    setFile(next);
  }

  async function submit(event) {
    event.preventDefault();
    if (!file) return setError("Please upload a document first.");
    setBusy(true); setError(""); setResult(null);
    const data = new FormData();
    data.append("document", file);
    data.append("colorMode", colorMode);
    data.append("paperSize", paperSize);
    data.append("sides", sides);
    data.append("copies", String(copies));
    try {
      const response = await fetch(`${API}/api/jobs`, { method: "POST", body: data });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not upload document.");
      setResult(payload.job);
    } catch (e) {
      setError(e.message || "Cannot connect to Smart Xerox. Check your internet or try again.");
    } finally {
      setBusy(false);
    }
  }

  const pageCount = result?.pageCount ?? localPages;
  const rate = paperSize === "A4"
    ? (colorMode === "bw" ? 2 : 10)
    : (colorMode === "bw" ? 4 : 20);
  const estimate = pageCount === null ? null
    : Math.ceil(pageCount / (sides === "double" ? 2 : 1)) * Number(copies) * rate;

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark"><Printer size={21}/></span><span>smart<span className="brand-accent">xerox</span><small>SELF-SERVICE PRINTING</small></span></a>
        <div className="secure-label"><ShieldCheck size={15}/> Simple. Secure. Convenient.</div>
      </header>

      <main className="main-wrap">
        <section className="intro">
          <div className="eyebrow"><span className="live-dot"/> YOUR PRINTING, MADE EASY</div>
          <h1>Print smarter.<br/><span>Skip the queue.</span></h1>
          <p>Upload your document, choose how you want it printed, and get it ready at the shop.</p>
          <div className="trust-row"><span><Clock3 size={15}/> Quick upload</span><span><ShieldCheck size={15}/> Private document handling</span></div>
        </section>

        <form className="workspace" onSubmit={submit}>
          <section className="panel upload-panel">
            <div className="section-heading"><div><span className="step">01</span><h2>Upload document</h2></div><span className="optional">MAX 50 MB</span></div>
            <label className={`dropzone ${dragging ? "dragging" : ""}`} onDragOver={e => {e.preventDefault();setDragging(true);}} onDragLeave={() => setDragging(false)} onDrop={e => {e.preventDefault();setDragging(false);chooseFile(e.dataTransfer.files?.[0]);}}>
              <input type="file" accept={accepted} onChange={e => chooseFile(e.target.files?.[0])}/>
              <span className="upload-icon"><UploadCloud size={27}/></span>
              <strong>Drop your file here</strong>
              <span className="muted">or <em>browse files</em> from your device</span>
              <span className="formats">PDF · DOC · DOCX · XLS · XLSX · JPG · PNG · CSV</span>
            </label>
            {file && <div className="file-card">
              <span className="file-icon">{fileIcon(file.name)}</span>
              <span className="file-info"><strong>{file.name}</strong><small>{formatBytes(file.size)}</small></span>
              <button type="button" className="icon-button" aria-label="Remove file" onClick={() => {setFile(null);setResult(null);}}><X size={18}/></button>
            </div>}
            <p className="privacy-note"><ShieldCheck size={14}/> Your document is uploaded securely to the shop's print system.</p>
          </section>

          <section className="panel options-panel">
            <div className="section-heading"><div><span className="step">02</span><h2>Print preferences</h2></div></div>
            <div className="field-group">
              <label className="field-label">Colour mode</label>
              <div className="choice-grid">
                <button type="button" className={`choice ${colorMode === "bw" ? "selected" : ""}`} onClick={() => {setColorMode("bw");setResult(null);}}>
                  <span className="choice-symbol bw-symbol"/> <span><strong>Black & white</strong><small>Economical printing</small></span>{colorMode === "bw" && <CheckCircle2 className="choice-check" size={18}/>}
                </button>
                <button type="button" className={`choice ${colorMode === "color" ? "selected" : ""}`} onClick={() => {setColorMode("color");setResult(null);}}>
                  <span className="choice-symbol color-symbol"/> <span><strong>Full colour</strong><small>Vibrant colour prints</small></span>{colorMode === "color" && <CheckCircle2 className="choice-check" size={18}/>}
                </button>
              </div>
            </div>
            <div className="settings-grid">
              <div className="field-group"><label className="field-label" htmlFor="paper">Paper size</label><select id="paper" value={paperSize} onChange={e => {setPaperSize(e.target.value);setResult(null);}}><option value="A4">A4</option><option value="A3">A3</option></select></div>
              <div className="field-group"><label className="field-label" htmlFor="sides">Print sides</label><select id="sides" value={sides} onChange={e => {setSides(e.target.value);setResult(null);}}><option value="single">Single-sided</option><option value="double">Double-sided</option></select></div>
              <div className="field-group copies-field"><label className="field-label" htmlFor="copies">Number of copies</label><div className="number-control"><button type="button" onClick={() => {setCopies(v => Math.max(1, v-1));setResult(null);}} aria-label="Decrease copies">−</button><input id="copies" type="number" min="1" max="500" value={copies} onChange={e => {setCopies(Math.min(500,Math.max(1,Number(e.target.value)||1)));setResult(null);}}/><button type="button" onClick={() => {setCopies(v => Math.min(500,v+1));setResult(null);}} aria-label="Increase copies">+</button></div></div>
            </div>
            <div className="route-note"><Printer size={17}/><span><strong>Smart printer routing</strong><small>Your shop will route B&W and colour jobs to their configured machines.</small></span></div>
          </section>

          <aside className="summary-panel">
            <div className="summary-title"><h2>Order summary</h2><span className="summary-tag">ESTIMATE</span></div>
            <div className="summary-line"><span>Document</span><strong className="summary-value">{file ? "1 file selected" : "Not selected"}</strong></div>
            <div className="summary-line"><span>Pages</span><strong>{pageCount === null ? "Calculated after processing" : pageCount}</strong></div>
            <div className="summary-line"><span>Copies</span><strong>{copies}</strong></div>
            <div className="summary-line"><span>Print mode</span><strong>{colorMode === "bw" ? "Black & white" : "Colour"}</strong></div>
            <div className="summary-total"><span>Estimated total</span><strong>{estimate === null ? "To be confirmed" : `₹${estimate.toFixed(2)}`}</strong></div>
            <p className="estimate-note">{estimate === null ? "For Word and Excel files, the final page count and price will be confirmed after document processing." : "Estimate based on the selected options and sample shop rates. Final amount is confirmed by the shop."}</p>
            <button className="submit-button" type="submit" disabled={busy || !file}>{busy ? "Uploading document…" : "Upload & prepare print job"} <ArrowRight size={18}/></button>
            <p className="payment-note"><ShieldCheck size={14}/> Payment will be available after the shop confirms your job.</p>
          </aside>
        </form>

        {error && <div className="alert error" role="alert">{error}</div>}
        {result && <section className="success-card">
          <div className="success-icon"><CheckCircle2 size={25}/></div>
          <div className="success-content"><h3>Document uploaded successfully</h3><p>Your job has been created. Keep this job ID for reference.</p><div className="job-id"><span>{result.id}</span><button onClick={() => navigator.clipboard?.writeText(result.id)} type="button" aria-label="Copy job ID"><Copy size={15}/></button></div>
          <strong className="success-price">{result.estimatedPrice == null ? "Price pending document processing" : `Estimated amount: ₹${Number(result.estimatedPrice).toFixed(2)}`}</strong>
          <small>Current status: Uploaded · This is not a payment confirmation or print confirmation.</small></div>
        </section>}

        <footer><span>© {new Date().getFullYear()} Smart Xerox</span><span><Smartphone size={14}/> Works on Android, iPhone & desktop</span></footer>
      </main>
    </div>
  );
}
