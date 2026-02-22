import { useMemo, useState } from "react";

const API_BASE = "http://127.0.0.1:8000";

export default function App() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(false);
  const [theme, setTheme] = useState("dark");
  const [files, setFiles] = useState([]);
  const [uploadStatus, setUploadStatus] = useState("");
  const [model, setModel] = useState("tinyllama");
  const modelOptions = [
    { label: "TinyLlama (fast)", value: "tinyllama" },
    { label: "Mistral 7B", value: "mistral" },
    { label: "Llama 3 8B", value: "llama3" },
  ];

  const styles = useMemo(() => getStyles(theme), [theme]);

  const appendMessage = (message) => {
    setMessages((prev) => [...prev, message]);
  };

  const updateAssistantMessage = (index, nextText) => {
    setMessages((prev) => {
      const next = [...prev];
      const current = next[index];
      next[index] = { ...current, content: nextText };
      return next;
    });
  };

  const askStream = async () => {
    if (!question.trim()) return;

    setLoading(true);
    setSources([]);
    setUploadStatus("");

    const userMessage = { role: "user", content: question.trim() };
    const assistantMessage = { role: "assistant", content: "" };

    setMessages((prev) => [...prev, userMessage, assistantMessage]);
    const assistantIndex = messages.length + 1;

    try {
      const res = await fetch(`${API_BASE}/api/chat/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, model }),
      });

      if (!res.body) {
        throw new Error("No response body");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let currentText = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          const payload = JSON.parse(trimmed);
          if (payload.type === "token") {
            currentText += payload.value;
            updateAssistantMessage(assistantIndex, currentText);
          }
          if (payload.type === "done") {
            setSources(payload.sources || []);
          }
        }
      }

      if (buffer.trim()) {
        const payload = JSON.parse(buffer.trim());
        if (payload.type === "done") {
          setSources(payload.sources || []);
        }
      }
    } catch {
      updateAssistantMessage(assistantIndex, "Error: could not reach backend.");
    } finally {
      setLoading(false);
      setQuestion("");
    }
  };

  const clearChat = () => {
    setMessages([]);
    setSources([]);
    setQuestion("");
    setUploadStatus("");
  };

  const onUpload = async () => {
    if (!files.length) return;
    setUploadStatus("Uploading...");
    try {
      const form = new FormData();
      files.forEach((file) => form.append("files", file));

      const res = await fetch(`${API_BASE}/api/upload`, {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      setUploadStatus(
        `Uploaded ${data.files_saved?.length || 0} file(s). Indexed ${data.chunks_indexed || 0} chunks.`
      );
    } catch {
      setUploadStatus("Upload failed. Check backend logs.");
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Tigray Offline-GPT</h1>
          <p style={styles.subtitle}>Localized knowledge engine for offline learning</p>
        </div>
        <div style={styles.headerActions}>
          <select
            style={styles.select}
            value={model}
            onChange={(e) => setModel(e.target.value)}
            disabled={loading}
          >
            {modelOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <button style={styles.ghostButton} onClick={clearChat}>
            Clear
          </button>
          <button
            style={styles.ghostButton}
            onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
          >
            {theme === "dark" ? "Light" : "Dark"}
          </button>
          <span style={styles.badge}>{loading ? "Thinking..." : "Ready"}</span>
        </div>
      </div>

      <div style={styles.grid}>
        <div style={styles.card}>
          <div style={styles.sectionHeader}>
            <span style={styles.label}>Chat</span>
            <span style={styles.muted}>{messages.length} messages</span>
          </div>
          <div style={styles.chatArea}>
            {messages.length === 0 && (
              <div style={styles.placeholder}>Ask your first question.</div>
            )}
            {messages.map((msg, idx) => (
              <div
                key={`${msg.role}-${idx}`}
                style={msg.role === "user" ? styles.userBubble : styles.assistantBubble}
              >
                <div style={styles.bubbleRole}>{msg.role === "user" ? "You" : "Tutor"}</div>
                <div style={styles.bubbleText}>{msg.content}</div>
              </div>
            ))}
          </div>

          <div style={styles.askBox}>
            <textarea
              rows={3}
              style={styles.textarea}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask a question from your textbooks..."
            />
            <button
              style={{ ...styles.button, opacity: loading || !question.trim() ? 0.6 : 1 }}
              onClick={askStream}
              disabled={loading || !question.trim()}
            >
              {loading ? "Thinking..." : "Ask"}
            </button>
          </div>
        </div>

        <div style={styles.sideColumn}>
          <div style={styles.card}>
            <label style={styles.label}>Sources</label>
            {sources.length > 0 ? (
              <ul style={styles.sources}>
                {sources.map((s, i) => (
                  <li key={i} style={styles.sourceItem}>
                    {s}
                  </li>
                ))}
              </ul>
            ) : (
              <div style={styles.muted}>No sources yet.</div>
            )}
          </div>

          <div style={styles.card}>
            <label style={styles.label}>Upload PDFs</label>
            <input
              type="file"
              multiple
              accept="application/pdf"
              onChange={(e) => setFiles(Array.from(e.target.files || []))}
            />
            <button
              style={{ ...styles.button, marginTop: 8, width: "100%" }}
              onClick={onUpload}
              disabled={!files.length}
            >
              Upload + Ingest
            </button>
            {uploadStatus && <div style={styles.muted}>{uploadStatus}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

const getStyles = (theme) => {
  const isDark = theme === "dark";
  const palette = isDark
    ? {
      bg: "linear-gradient(180deg, #0b1220, #0f172a)",
      card: "#0f172a",
      border: "#1f2937",
      text: "#e2e8f0",
      muted: "#94a3b8",
      accent: "#2563eb",
      bubbleUser: "#1d4ed8",
      bubbleAssistant: "#111827",
    }
    : {
      bg: "linear-gradient(180deg, #f8fafc, #eef2f7)",
      card: "#ffffff",
      border: "#e2e8f0",
      text: "#0f172a",
      muted: "#64748b",
      accent: "#2563eb",
      bubbleUser: "#dbeafe",
      bubbleAssistant: "#f1f5f9",
    };

  return {
    page: {
      minHeight: "100vh",
      padding: 24,
      background: palette.bg,
      color: palette.text,
      fontFamily: "Segoe UI, sans-serif",
    },
    header: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 16,
    },
    headerActions: { display: "flex", gap: 8, alignItems: "center" },
    title: { margin: 0, fontSize: 28, fontWeight: 700 },
    subtitle: { margin: "4px 0 0", color: palette.muted },
    badge: {
      padding: "6px 12px",
      borderRadius: 999,
      background: palette.card,
      color: palette.muted,
      fontSize: 12,
      border: `1px solid ${palette.border}`,
    },
    card: {
      background: palette.card,
      border: `1px solid ${palette.border}`,
      borderRadius: 12,
      padding: 16,
      boxShadow: "0 4px 16px rgba(0,0,0,0.15)",
    },
    sectionHeader: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 8,
    },
    label: { fontSize: 12, color: palette.muted, marginBottom: 6, display: "block" },
    textarea: {
      width: "100%",
      background: isDark ? "#0b1220" : "#f8fafc",
      color: palette.text,
      border: `1px solid ${palette.border}`,
      borderRadius: 8,
      padding: 10,
      resize: "vertical",
    },
    actions: { marginTop: 10, display: "flex", gap: 8 },
    button: {
      background: palette.accent,
      color: "white",
      border: "none",
      borderRadius: 8,
      padding: "8px 14px",
      cursor: "pointer",
    },
    ghostButton: {
      background: "transparent",
      color: palette.text,
      border: `1px solid ${palette.border}`,
      borderRadius: 8,
      padding: "6px 12px",
      cursor: "pointer",
    },
    select: {
      background: palette.card,
      color: palette.text,
      border: `1px solid ${palette.border}`,
      borderRadius: 8,
      padding: "6px 10px",
      cursor: "pointer",
    },
    grid: {
      display: "grid",
      gridTemplateColumns: "2fr 1fr",
      gap: 16,
      alignItems: "start",
    },
    sideColumn: { display: "flex", flexDirection: "column", gap: 16 },
    chatArea: {
      minHeight: 260,
      maxHeight: 420,
      overflowY: "auto",
      paddingRight: 6,
      marginBottom: 12,
    },
    placeholder: {
      color: palette.muted,
      padding: "24px 0",
    },
    askBox: { display: "grid", gap: 10 },
    userBubble: {
      background: palette.bubbleUser,
      color: isDark ? "#e2e8f0" : "#0f172a",
      padding: 12,
      borderRadius: 12,
      marginBottom: 10,
      alignSelf: "flex-end",
    },
    assistantBubble: {
      background: palette.bubbleAssistant,
      color: palette.text,
      padding: 12,
      borderRadius: 12,
      marginBottom: 10,
      alignSelf: "flex-start",
    },
    bubbleRole: { fontSize: 11, color: palette.muted, marginBottom: 6 },
    bubbleText: { whiteSpace: "pre-wrap", lineHeight: 1.5 },
    sources: { margin: 0, paddingLeft: 18 },
    sourceItem: { color: palette.muted, marginBottom: 6 },
    muted: { color: palette.muted, marginTop: 8 },
  };
};