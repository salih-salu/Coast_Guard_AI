import { useState, useRef, useEffect } from "react";
import { sendChatMessage } from "../services/api";

function Chatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    { from: "bot", text: "Hello, I'm Coast Guard Assistant. How can I help?" },
  ]);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const send = async (e) => {
    e.preventDefault();
    const userText = input.trim();
    if (!userText || loading) return;

    const userMsg = { from: "user", text: userText };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await sendChatMessage(userText);
      const botReply = res.data?.reply || "I received your message.";
      setMessages((prev) => [...prev, { from: "bot", text: botReply }]);
    } catch (err) {
      console.warn("Backend chat error, using local fallback:", err);
      setMessages((prev) => [
        ...prev,
        {
          from: "bot",
          text: "Live chat is unavailable. For immediate emergencies, call Coast Guard Helpline 1554 or 112.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {open && (
        <div className="chat-box">
          <div className="chat-head">
            <span>Coast Guard Assistant</span>
            <button type="button" aria-label="Close assistant" onClick={() => setOpen(false)}>×</button>
          </div>
          <div className="chat-msgs">
            {messages.map((m, i) => (
              <div key={i} className={`msg ${m.from}`}>{m.text}</div>
            ))}
            {loading && <div className="msg bot"><em>Thinking...</em></div>}
            <div ref={endRef} />
          </div>
          <form className="chat-form" onSubmit={send}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about weather, fishing, SOS..."
              disabled={loading}
            />
            <button type="submit" disabled={loading}>Send</button>
          </form>
        </div>
      )}
      {!open && (
        <button className="chat-fab" type="button" onClick={() => setOpen(true)} aria-label="Open Coast Guard Assistant" title="Open Coast Guard Assistant">
          <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H7l-4 2v-5.5A7.5 7.5 0 1 1 20 11.5Z" />
            <path d="M8 10h8M8 14h5" />
          </svg>
        </button>
      )}
    </>
  );
}

export default Chatbot;
