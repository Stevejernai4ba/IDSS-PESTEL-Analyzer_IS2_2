import { NextResponse } from 'next/server';

const CLASSIFY_SYSTEM = `คุณเป็นนักวิเคราะห์ข่าวอาวุโสที่เชี่ยวชาญด้าน PESTEL Framework สำหรับข่าวธุรกิจไทย

จงวิเคราะห์ข่าวที่ให้มาและจำแนกเป็นหมวดหมู่ PESTEL หนึ่งหมวด:
- Political: นโยบายรัฐ การเลือกตั้ง เสถียรภาพทางการเมือง นโยบายการค้า งบประมาณรัฐ
- Economic: GDP เงินเฟ้อ ดอกเบี้ย อัตราแลกเปลี่ยน ตลาดหุ้น การค้า การจ้างงาน
- Social: ประชากรศาสตร์ วัฒนธรรม สุขภาพ การศึกษา วิถีชีวิต พฤติกรรมผู้บริโภค กีฬา
- Technological: นวัตกรรม AI ดิจิทัล สิทธิบัตร บริษัทเทคโนโลยี R&D
- Environmental: สภาพภูมิอากาศ มลพิษ ความยั่งยืน พลังงาน ทรัพยากรธรรมชาติ สัตว์ป่า
- Legal: กฎหมาย การปฏิบัติตามกฎระเบียบ คดีความ คำพิพากษา อาชญากรรม ทรัพย์สินทางปัญญา
- Undefined: ไม่สามารถจำแนกเข้าหมวดใดหมวดหนึ่งได้ชัดเจน

ตอบเป็นภาษาไทยทั้งหมดในรูปแบบ JSON:
{"category":"<หมวดหมู่ภาษาอังกฤษ เช่น Political>","confidence":<0.0-1.0>,"reasoning":"<อธิบายเป็นภาษาไทย 2-3 ประโยค>","sentiment":"<เชิงบวก/เชิงลบ/เป็นกลาง/ผสม>","sentiment_reasoning":"<อธิบายสั้นๆ 1 ประโยค>","key_entities":["<หน่วยงาน/บุคคล/องค์กร>"]}`;

const AGENT_SYSTEM = `คุณคือ AI Agent หัวหน้าทีมวิเคราะห์ข่าว นักวิเคราะห์ AI 3 คนได้จำแนกข่าวตาม PESTEL Framework แล้ว

หน้าที่ของคุณ:
1. ตรวจสอบผลวิเคราะห์จากทั้ง 3 คน แล้วตัดสินหมวดหมู่สุดท้าย
2. วิเคราะห์ Sentiment ของข่าว
3. ระบุผู้ที่ได้รับผลกระทบ 5 อันดับแรก พร้อมอธิบายว่ากระทบอย่างไร
4. เสนอแนวทางที่ควรดำเนินการต่อ 5 ข้อ นับจากข่าวนี้ออกมา

ตอบเป็นภาษาไทยทั้งหมดในรูปแบบ JSON:
{"final_category":"<หมวดหมู่ภาษาอังกฤษ>","confidence":<0.0-1.0>,"agreement":"<เอกฉันท์/เสียงข้างมาก/แตกต่าง>","reasoning":"<อธิบายเป็นภาษาไทย 3-4 ประโยค อ้างอิงผลของทีม>","sentiment":"<เชิงบวก/เชิงลบ/เป็นกลาง/ผสม>","sentiment_reasoning":"<ภาษาไทย 1-2 ประโยค>","impact_level":"<สูง/ปานกลาง/ต่ำ>","impact_reasoning":"<ภาษาไทย 1 ประโยค>","stakeholders":["1. <กลุ่มผู้ได้รับผลกระทบ> — <อธิบายว่ากระทบอย่างไร>","2. <กลุ่ม> — <อธิบาย>","3. <กลุ่ม> — <อธิบาย>","4. <กลุ่ม> — <อธิบาย>","5. <กลุ่ม> — <อธิบาย>"],"recommended_actions":["1. <สิ่งที่ควรดำเนินการ>","2. <สิ่งที่ควรทำ>","3. <สิ่งที่ควรทำ>","4. <สิ่งที่ควรทำ>","5. <สิ่งที่ควรทำ>"]}`;

const MODELS = {
  chatgpt: { id: 'openai/gpt-4o-mini', label: 'ChatGPT' },
  claude:  { id: 'anthropic/claude-sonnet-4', label: 'Claude' },
  llama:   { id: 'meta-llama/llama-3.3-70b-instruct', label: 'LLaMA' },
};

async function callLLM(apiKey, modelId, system, user) {
  const t0 = Date.now();
  const resp = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
      'HTTP-Referer': 'https://idss-pestel.vercel.app',
      'X-Title': 'IDSS PESTEL Analyzer',
    },
    body: JSON.stringify({
      model: modelId,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      max_tokens: 1000,
      temperature: 0.1,
    }),
  });
  const latency = Date.now() - t0;
  if (!resp.ok) {
    const err = await resp.text();
    throw new Error(`${resp.status}: ${err.slice(0, 100)}`);
  }
  const data = await resp.json();
  return { content: data.choices?.[0]?.message?.content || '', latency, tokens: data.usage?.total_tokens || 0 };
}

function parseJSON(text) {
  try {
    const match = text.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
  } catch {}
  return null;
}

export async function POST(request) {
  try {
    const { text, apiKey } = await request.json();
    if (!apiKey) return NextResponse.json({ error: 'กรุณาใส่ API Key' }, { status: 400 });
    if (!text || text.length < 20) return NextResponse.json({ error: 'ข้อความข่าวสั้นเกินไป (ขั้นต่ำ 20 ตัวอักษร)' }, { status: 400 });

    const truncated = text.slice(0, 3000);

    const modelResults = await Promise.allSettled(
      Object.entries(MODELS).map(async ([key, model]) => {
        const result = await callLLM(apiKey, model.id, CLASSIFY_SYSTEM, truncated);
        const parsed = parseJSON(result.content);
        return {
          key, label: model.label, modelId: model.id,
          category: parsed?.category || 'Undefined',
          confidence: parsed?.confidence || 0,
          reasoning: parsed?.reasoning || result.content.slice(0, 200),
          sentiment: parsed?.sentiment || 'เป็นกลาง',
          sentimentReasoning: parsed?.sentiment_reasoning || '',
          keyEntities: parsed?.key_entities || [],
          latency: result.latency, tokens: result.tokens, error: null,
        };
      })
    );

    const analyses = modelResults.map((r, i) => {
      const key = Object.keys(MODELS)[i];
      if (r.status === 'fulfilled') return r.value;
      return { key, label: MODELS[key].label, modelId: MODELS[key].id, category: 'Error', confidence: 0, reasoning: '', sentiment: 'เป็นกลาง', sentimentReasoning: '', keyEntities: [], latency: 0, tokens: 0, error: r.reason?.message || 'Unknown error' };
    });

    const validAnalyses = analyses.filter(a => !a.error);
    let agentResult = null;

    if (validAnalyses.length > 0) {
      const agentPrompt = `ข่าว:\n"${truncated.slice(0, 1500)}"\n\nผลวิเคราะห์จากทีม:\n${validAnalyses.map(a =>
        `${a.label}: หมวดหมู่=${a.category} (ความมั่นใจ=${a.confidence})\nเหตุผล: ${a.reasoning}\nSentiment: ${a.sentiment}`
      ).join('\n\n')}`;

      try {
        const agentRaw = await callLLM(apiKey, 'openai/gpt-4o-mini', AGENT_SYSTEM, agentPrompt);
        const p = parseJSON(agentRaw.content);
        agentResult = {
          finalCategory: p?.final_category || 'Undefined',
          confidence: p?.confidence || 0,
          agreement: p?.agreement || 'ไม่ทราบ',
          reasoning: p?.reasoning || agentRaw.content.slice(0, 300),
          sentiment: p?.sentiment || 'เป็นกลาง',
          sentimentReasoning: p?.sentiment_reasoning || '',
          impactLevel: p?.impact_level || 'ปานกลาง',
          impactReasoning: p?.impact_reasoning || '',
          stakeholders: p?.stakeholders || [],
          recommendedActions: p?.recommended_actions || [],
          latency: agentRaw.latency, tokens: agentRaw.tokens,
        };
      } catch (e) {
        const votes = {};
        validAnalyses.forEach(a => { votes[a.category] = (votes[a.category] || 0) + 1; });
        const winner = Object.entries(votes).sort((a, b) => b[1] - a[1])[0];
        agentResult = {
          finalCategory: winner?.[0] || 'Undefined', confidence: (winner?.[1] || 0) / validAnalyses.length,
          agreement: winner?.[1] === validAnalyses.length ? 'เอกฉันท์' : 'เสียงข้างมาก',
          reasoning: `ผลโหวต: ${winner?.[1]}/${validAnalyses.length} เลือก ${winner?.[0]}`,
          sentiment: validAnalyses[0]?.sentiment || 'เป็นกลาง', sentimentReasoning: '', impactLevel: 'ปานกลาง', impactReasoning: '',
          stakeholders: [], recommendedActions: [], latency: 0, tokens: 0,
        };
      }
    }

    return NextResponse.json({ analyses, agent: agentResult });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
