'use client';

import { useState } from 'react';

function SentimentBadge({ sentiment }) {
  const s = (sentiment || '').toLowerCase();
  const cls = s.includes('บวก') || s.includes('positive') ? 'positive'
    : s.includes('ลบ') || s.includes('negative') ? 'negative'
    : s.includes('ผสม') || s.includes('mixed') ? 'mixed' : 'neutral';
  return <span className={`sentiment-badge ${cls}`}>{sentiment}</span>;
}

function confidenceColor(v) {
  if (v >= 0.8) return '#22c55e';
  if (v >= 0.6) return '#f59e0b';
  return '#ef4444';
}

export default function Home() {
  const [apiKey, setApiKey] = useState('');
  const [newsText, setNewsText] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const analyze = async () => {
    if (!apiKey) { setError('กรุณาใส่ OpenRouter API Key'); return; }
    if (!newsText || newsText.length < 20) { setError('กรุณาวางข่าว (ขั้นต่ำ 20 ตัวอักษร)'); return; }
    setLoading(true);
    setError('');
    setResult(null);
    setStatus('กำลังส่งข่าวไปยัง LLM 3 ตัวพร้อมกัน...');
    try {
      const resp = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: newsText, apiKey }),
      });
      const data = await resp.json();
      if (data.error) throw new Error(data.error);
      setResult(data);
      setStatus('วิเคราะห์เสร็จสมบูรณ์');
    } catch (e) {
      setError(e.message);
      setStatus('');
    } finally {
      setLoading(false);
    }
  };

  const hasKey = apiKey.startsWith('sk-or-');
  const totalLatency = result ? (result.analyses || []).reduce((s, a) => s + (a.latency || 0), 0) + (result.agent?.latency || 0) : 0;
  const totalTokens = result ? (result.analyses || []).reduce((s, a) => s + (a.tokens || 0), 0) + (result.agent?.tokens || 0) : 0;

  return (
    <div className="app">
      <header className="header">
        <h1>IDSS — PESTEL Intelligence</h1>
        <p>ระบบสนับสนุนการตัดสินใจอัจฉริยะ สำหรับจำแนกข่าวภาษาไทยด้วย Large Language Models</p>
      </header>

      <div className="api-bar">
        <input type="password" value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="OpenRouter API Key (sk-or-v1-...)" />
        <div className={`api-status ${hasKey ? 'ok' : 'no'}`}>{hasKey ? 'เชื่อมต่อแล้ว' : 'ยังไม่ได้ใส่ Key'}</div>
      </div>

      <div className="input-section">
        <label>ข่าวที่ต้องการวิเคราะห์</label>
        <textarea value={newsText} onChange={e => setNewsText(e.target.value)} placeholder="วางข่าวภาษาไทยที่นี่ หรือ copy มาจากเว็บข่าว..." rows={6} />
        <div className="char-count">{newsText.length} ตัวอักษร</div>
        <div className="actions">
          <button className="btn btn-primary" onClick={analyze} disabled={loading || !hasKey}>
            {loading ? 'กำลังวิเคราะห์...' : 'วิเคราะห์'}
          </button>
          <button className="btn btn-secondary" onClick={() => { setNewsText(''); setResult(null); setError(''); setStatus(''); }}>
            ล้าง
          </button>
          <div className="divider" />
          {result && (
            <span style={{ fontSize: 11, color: 'var(--text-quaternary)', fontFamily: "'JetBrains Mono', monospace" }}>
              {totalLatency}ms | {totalTokens} tokens
            </span>
          )}
        </div>
      </div>

      {error && (
        <div style={{ padding: '10px 14px', background: 'var(--red-dim)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 6, marginBottom: 16, fontSize: 13, color: 'var(--red)' }}>
          {error}
        </div>
      )}

      {loading && (
        <div className="status-bar">
          <div className="dot running" />
          {status}
        </div>
      )}

      {result && (
        <>
          {/* 3 Model Cards */}
          <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>
            ผลวิเคราะห์จาก LLM แต่ละตัว
          </div>
          <div className="results-grid">
            {(result.analyses || []).map((a, i) => (
              <div key={i} className="result-card">
                <div className="model-name">{a.label}</div>
                {a.error ? (
                  <div style={{ color: 'var(--red)', fontSize: 13 }}>ผิดพลาด: {a.error}</div>
                ) : (
                  <>
                    <div className="category">{a.category}</div>

                    {/* Confidence - ตัวใหญ่ สีชัด */}
                    <div style={{ fontSize: 32, fontWeight: 700, color: confidenceColor(a.confidence), letterSpacing: '-0.03em', marginBottom: 6, fontFamily: "'JetBrains Mono', monospace" }}>
                      {(a.confidence * 100).toFixed(0)}%
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-quaternary)', marginBottom: 12 }}>ความมั่นใจ</div>

                    <div style={{ marginBottom: 10 }}>
                      <SentimentBadge sentiment={a.sentiment} />
                    </div>
                    <div className="reasoning">{a.reasoning}</div>
                    {a.sentimentReasoning && (
                      <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-quaternary)' }}>
                        {a.sentimentReasoning}
                      </div>
                    )}
                    {a.keyEntities && a.keyEntities.length > 0 && (
                      <div style={{ marginTop: 8, fontSize: 11, color: 'var(--text-quaternary)' }}>
                        หน่วยงานที่เกี่ยวข้อง: {a.keyEntities.join(', ')}
                      </div>
                    )}
                    <div className="meta-row">
                      <span>{a.latency}ms</span>
                      <span>{a.tokens} tokens</span>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>

          {/* Agent Decision */}
          {result.agent && (
            <div className="agent-section">
              <div className="section-label">ผลตัดสินใจจาก AI Agent</div>

              <div className="agreement-bar">
                {(result.analyses || []).filter(a => !a.error).map((a, i) => (
                  <span key={i} className={`agreement-tag ${a.category === result.agent.finalCategory ? 'agree' : 'disagree'}`}>
                    {a.label}: {a.category}
                  </span>
                ))}
              </div>

              <div className="agent-verdict">
                <div className="verdict-item">
                  <div className="label">หมวดหมู่สุดท้าย</div>
                  <div className="value">{result.agent.finalCategory}</div>
                </div>
                <div className="verdict-item">
                  <div className="label">ความมั่นใจ</div>
                  <div className="value" style={{ color: confidenceColor(result.agent.confidence), fontFamily: "'JetBrains Mono', monospace" }}>
                    {(result.agent.confidence * 100).toFixed(0)}%
                  </div>
                </div>
                <div className="verdict-item">
                  <div className="label">มติ</div>
                  <div className="value" style={{ fontSize: 20 }}>{result.agent.agreement}</div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 16 }}>
                <div>
                  <div className="label" style={{ marginBottom: 4 }}>Sentiment</div>
                  <SentimentBadge sentiment={result.agent.sentiment} />
                  {result.agent.sentimentReasoning && (
                    <div style={{ fontSize: 12, color: 'var(--text-quaternary)', marginTop: 6 }}>{result.agent.sentimentReasoning}</div>
                  )}
                </div>
                <div>
                  <div className="label" style={{ marginBottom: 4 }}>ระดับผลกระทบ</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: result.agent.impactLevel === 'สูง' ? 'var(--red)' : result.agent.impactLevel === 'ปานกลาง' ? 'var(--amber)' : 'var(--text-secondary)' }}>
                    {result.agent.impactLevel}
                  </div>
                  {result.agent.impactReasoning && (
                    <div style={{ fontSize: 12, color: 'var(--text-quaternary)', marginTop: 6 }}>{result.agent.impactReasoning}</div>
                  )}
                </div>
              </div>

              <div className="agent-reasoning">{result.agent.reasoning}</div>

              {/* Stakeholders */}
              {result.agent.stakeholders && result.agent.stakeholders.length > 0 && (
                <div style={{ marginTop: 20, borderTop: '1px solid var(--border)', paddingTop: 16 }}>
                  <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>
                    ผู้ที่ได้รับผลกระทบ
                  </div>
                  {result.agent.stakeholders.map((s, i) => (
                    <div key={i} style={{ padding: '10px 14px', background: i % 2 === 0 ? 'var(--bg-surface)' : 'transparent', borderRadius: 6, marginBottom: 2, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                      {s}
                    </div>
                  ))}
                </div>
              )}

              {/* Recommended Actions */}
              {result.agent.recommendedActions && result.agent.recommendedActions.length > 0 && (
                <div style={{ marginTop: 20, borderTop: '1px solid var(--border)', paddingTop: 16 }}>
                  <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>
                    แนวทางที่ควรดำเนินการ
                  </div>
                  {result.agent.recommendedActions.map((a, i) => (
                    <div key={i} style={{ padding: '10px 14px', background: i % 2 === 0 ? 'var(--bg-surface)' : 'transparent', borderRadius: 6, marginBottom: 2, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                      {a}
                    </div>
                  ))}
                </div>
              )}

              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10, marginTop: 16, fontSize: 11, color: 'var(--text-quaternary)', fontFamily: "'JetBrains Mono', monospace", display: 'flex', justifyContent: 'space-between' }}>
                <span>Agent: {result.agent.latency}ms</span>
                <span>{result.agent.tokens} tokens</span>
              </div>
            </div>
          )}
        </>
      )}

      <footer className="footer">
        IDSS PESTEL Intelligence — IS2 Special Project, M.Sc. AI for Business Analytics, KMITL 2026
      </footer>
    </div>
  );
}
