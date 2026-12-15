import { useState, useRef, useEffect } from "react";
<<<<<<< HEAD
import { sendChatMessage } from "../services/api";
=======

function getReply(text) {
  const t = text.toLowerCase();
  if (t.includes("weather") || t.includes("wave")) return "Check the Weather section for live wave height, wind and visibility.";
  if (t.includes("alert") || t.includes("risk")) return "Active alerts are shown in the Alerts section, colored by High, Medium and Low risk.";
  if (t.includes("emergency") || t.includes("help") || t.includes("sos")) return "Press the red SOS button at the top for emergency numbers. Coast Guard helpline: 7736596093.";
  if (t.includes("fish")) return "Always check wave height and wind before going to sea. Avoid the sea when risk is High.";
  return "I can help with weather, alerts and emergency contacts. Try asking: 'Is it safe to go fishing?'";
}
>>>>>>> origin/Salih

function Chatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
<<<<<<< HEAD
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    { from: "bot", text: "Hello, I'm Coast Guard Assistant. How can I help?" },
=======
  const [messages, setMessages] = useState([
    { from: "bot", text: "Hi! I'm Coastal Guard Assistant 🌊 How can I help you?" },
>>>>>>> origin/Salih
  ]);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

<<<<<<< HEAD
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
=======
  const send = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    const userMsg = { from: "user", text: input };
    const botMsg = { from: "bot", text: getReply(input) };
    setMessages((m) => [...m, userMsg, botMsg]);
    setInput("");
>>>>>>> origin/Salih
  };

  return (
    <>
      {open && (
        <div className="chat-box">
          <div className="chat-head">
<<<<<<< HEAD
            <span>Coast Guard Assistant</span>
            <button type="button" aria-label="Close assistant" onClick={() => setOpen(false)}>×</button>
=======
            <span>🤖 Coastal Assistant</span>
            <button onClick={() => setOpen(false)}>✕</button>
>>>>>>> origin/Salih
          </div>
          <div className="chat-msgs">
            {messages.map((m, i) => (
              <div key={i} className={`msg ${m.from}`}>{m.text}</div>
            ))}
<<<<<<< HEAD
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
=======
            <div ref={endRef} />
          </div>
          <form className="chat-form" onSubmit={send}>
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type your question..." />
            <button type="submit">Send</button>
          </form>
        </div>
      )}
      <button className="chat-fab" onClick={() => setOpen(!open)}>
        {open ? "✕" : "💬"}
      </button>
>>>>>>> origin/Salih
    </>
  );
}

<<<<<<< HEAD
export default Chatbot;
=======
export default Chatbot;
>>>>>>> origin/Salih
