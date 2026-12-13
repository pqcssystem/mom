```react
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Mic, FileText, LayoutTemplate, Database, Settings, Plus, Search,
  Trash2, ArrowLeft, Download, Upload, X, Pause, Play, Square,
  Printer, Copy, Share2, RefreshCw, Edit3, ZoomIn, MessageSquare,
  AlertTriangle, ChevronRight, RotateCcw, CheckCircle2, Sparkles
} from 'lucide-react';

// ==================== 1. CONSTANTS & SAFE LOCAL STORAGE ====================
const TRANSFORMERS_CDN = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.4.0';

const LS_KEYS = {
  NOTES: 'notula_local_notes',
  SETTINGS: 'notula_local_settings',
  ACTIVE_JOB: 'notula_local_active_job',
  CUSTOM_TPL: 'notula_local_custom_tpl'
};

const memFallbackStore = {};
let lsAvailable = true;

const safeLocalStorage = {
  test() {
    try {
      const k = '__notula_ls_test__';
      window.localStorage.setItem(k, '1');
      window.localStorage.removeItem(k);
      lsAvailable = true;
    } catch (e) {
      lsAvailable = false;
    }
    return lsAvailable;
  },
  isAvailable() {
    return lsAvailable;
  },
  get(key) {
    try {
      if (lsAvailable) return window.localStorage.getItem(key);
    } catch (e) {
      lsAvailable = false;
    }
    return Object.prototype.hasOwnProperty.call(memFallbackStore, key)
      ? memFallbackStore[key]
      : null;
  },
  set(key, value, onQuotaError) {
    const str = String(value);
    memFallbackStore[key] = str;
    if (!lsAvailable) return false;
    try {
      window.localStorage.setItem(key, str);
      return true;
    } catch (e) {
      if (e && (e.name === 'QuotaExceededError' || e.code === 22)) {
        if (onQuotaError) onQuotaError();
      }
      return false;
    }
  },
  remove(key) {
    delete memFallbackStore[key];
    try {
      if (lsAvailable) window.localStorage.removeItem(key);
    } catch (e) {}
  },
  getUsageKB() {
    let totalChars = 0;
    try {
      if (lsAvailable) {
        for (let i = 0; i < window.localStorage.length; i++) {
          const k = window.localStorage.key(i);
          if (k && k.startsWith('notula_')) {
            totalChars += k.length + (window.localStorage.getItem(k) || '').length;
          }
        }
      } else {
        Object.keys(memFallbackStore).forEach((k) => {
          totalChars += k.length + String(memFallbackStore[k] || '').length;
        });
      }
    } catch (e) {}
    return Math.max(1, Math.round((totalChars * 2) / 1024));
  }
};

// ==================== 2. PURE JS HELPERS & SAMPLE DATA ====================
function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

function fmtDateShort(ts) {
  try {
    return new Date(ts).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  } catch (e) {
    return '-';
  }
}

function escHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function parseAttendeesList(raw) {
  return String(raw || '')
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const cleaned = line.replace(/^\d+\.\s*/, '');
      const idx = cleaned.indexOf('-');
      if (idx > 0) {
        return {
          name: cleaned.slice(0, idx).trim(),
          org: '- ' + cleaned.slice(idx + 1).trim()
        };
      }
      return { name: cleaned, org: '' };
    });
}

function getSampleMeta() {
  return {
    project: 'AZUR BALI - INTERIOR BUNGALOW 9',
    subtitle: 'MOM Weekly Coordination Meeting',
    date: 'Wednesday, 2 December 2026',
    time: '15:00 – 16:30 WITA',
    location: 'Site Office BTID Meeting Room A',
    attendees: [
      '1. Hendri - BTID',
      '2. Richy - BTID',
      '3. Eka Santika - BTID',
      '4. Laurencia - BTID',
      '5. Paramita - BTID',
      '6. Julian - BTID',
      '7. Kadek - BTID',
      '8. Ari Sonhara - BTID',
      '9. Kadek - BTID',
      '10. Ari Sonhara - BTID',
      '11. Ihwan - BTID',
      '12. Priskila - LUBAN',
      '13. Peter Shang - LUBAN',
      '14. Jannliu - LUBAN'
    ].join('\n')
  };
}

function getSampleRows() {
  const base = [
    { no: '1', matter: 'Review interior mock-up & approval on Bungalow 9 finishes', pic: 'Julian / Peter Shang', due: '05 Dec 2026' },
    { no: '2', matter: 'BTID coordination regarding electrical routing & service access', pic: 'Ari Sonhara / Kadek', due: '07 Dec 2026' },
    { no: '3', matter: 'Material delivery schedule for specialized bungalow fittings', pic: 'Laurencia / Priskila', due: '09 Dec 2026' },
    { no: '4', matter: 'Site coordination for structural adjustments & interior fit-out', pic: 'Hendri / Jannliu', due: '11 Dec 2026' },
    { no: '5', matter: 'Weekly progress report & site inspection schedule', pic: 'Richy', due: '12 Dec 2026' }
  ];
  while (base.length < 13) {
    base.push({ no: '', matter: '', pic: '', due: '' });
  }
  return base;
}

function createSampleNote() {
  const meta = getSampleMeta();
  const rows = getSampleRows();
  return {
    id: 'sample_azur_bali_9',
    title: 'AZUR BALI - INTERIOR BUNGALOW 9',
    category: 'Proyek',
    createdAt: Date.now(),
    audioDuration: 5400,
    engineUsed: '100% Lokal',
    transcript: [
      '[00:05] Hendri (BTID): Selamat sore rekan-rekan BTID dan tim LUBAN. Hari ini kita review progres interior Bungalow 9.',
      '[01:20] Julian (BTID): Mock-up finishing interior Bungalow 9 sudah siap. Disepakati bersama Peter Shang untuk finalisasi approval sebelum 5 Dec 2026.',
      '[03:10] Ari Sonhara (BTID): Untuk jalur kelistrikan dan service access, saya bersama Kadek akan sinkronkan gambar kerja maksimal 7 Dec 2026.',
      '[05:45] Laurencia (BTID): Jadwal pengiriman material fittings khusus akan kami konfirmasi bersama Priskila dari LUBAN paling lambat 9 Dec 2026.',
      '[08:15] Richy (BTID): Laporan progres mingguan dan jadwal inspeksi lapangan akan saya kirimkan pada 12 Dec 2026.'
    ].join('\n'),
    summary: {
      executiveSummary:
        'Rapat koordinasi mingguan BTID dan LUBAN membahas persetujuan mock-up interior Bungalow 9, sinkronisasi jalur kelistrikan, jadwal pengiriman material fittings khusus, serta inspeksi lapangan.',
      mainTopics: [
        'Persetujuan mock-up & finishing interior Bungalow 9',
        'Koordinasi jalur elektrikal & akses servis',
        'Jadwal pengiriman material fittings khusus dari LUBAN',
        'Penyesuaian struktur & jadwal inspeksi mingguan'
      ],
      keyDecisions: [
        'Disepakati approval finishing interior Bungalow 9 selesai paling lambat 5 Dec 2026.',
        'Pengiriman material fittings khusus dikawal bersama oleh Laurencia (BTID) dan Priskila (LUBAN).'
      ],
      actionItems: rows
        .filter((r) => r.matter)
        .map((r) => ({ task: r.matter, pic: r.pic, deadline: r.due, done: false })),
      openIssues: ['Menunggu konfirmasi akhir akses servis area timur Bungalow 9.']
    },
    momMeta: meta,
    momRows: rows,
    chatHistory: []
  };
}

// ==================== 3. 100% LOCAL NLP ENGINE (< 50ms, ZERO SERVER) ====================
const KNOWN_PICS = [
  'Hendri', 'Richy', 'Eka Santika', 'Laurencia', 'Paramita', 'Julian',
  'Kadek', 'Ari Sonhara', 'Ihwan', 'Priskila', 'Peter Shang', 'Jannliu', 'BTID', 'LUBAN'
];

function extractPICFromSentence(sentence, attendeesRaw) {
  const extraNames = parseAttendeesList(attendeesRaw || '')
    .map((a) => a.name)
    .filter((n) => n.length > 2);
  const pool = [...new Set([...extraNames, ...KNOWN_PICS])];
  const found = [];
  const low = sentence.toLowerCase();
  for (const name of pool) {
    if (low.includes(name.toLowerCase()) && !found.includes(name)) {
      found.push(name);
      if (found.length >= 2) break;
    }
  }
  if (found.length) return found.join(' / ');
  const pat = sentence.match(/(?:PIC|oleh|Pak|Bu|Bapak|Ibu|Mas|Mba|Tim)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)/);
  return pat ? pat[1] : '-';
}

function extractDueDateFromSentence(sentence) {
  const re = /(\b\d{1,2}\s+(?:jan|feb|mar|apr|mei|may|jun|jul|agu|aug|sep|okt|oct|nov|des|dec)[a-z]*(?:\s+\d{4})?\b|\bW[1-4]\b|\b(?:senin|selasa|rabu|kamis|jumat|sabtu|minggu|besok|minggu depan|bulan depan)\b)/i;
  const m = sentence.match(re);
  return m ? m[1] : '-';
}

function buildSmartLocalSummaryAndMoM(transcriptText, attendeesRaw) {
  const rawLines = String(transcriptText || '')
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

  const cleanSentences = [];
  rawLines.forEach((line) => {
    const stripped = line.replace(/^\[\d{1,2}:\d{2}\]\s*(?:[^:]{1,35}:\s*)?/, '').trim();
    if (!stripped) return;
    stripped.split(/(?<=[.!?])\s+/).forEach((s) => {
      const t = s.trim();
      if (t.length > 6) cleanSentences.push(t);
    });
  });

  const decisionRe = /(disepakati|diputuskan|sepakat|setuju|final|disetujui|keputusan|approved|confirmed|agreed|decided)/i;
  const actionRe = /(akan|harus|tolong|mohon|target|deadline|maksimal|kirim|buat|cek|koordinasi|follow[\s-]?up|review|selesai|perbaiki|siapkan|jadwal|approval|delivery|inspeksi)/i;
  const issueRe = /(kendala|masalah|hambatan|menunggu|belum|issue|problem|pending|risiko|revisi)/i;

  const keyDecisions = [];
  const actionItems = [];
  const openIssues = [];
  const mainTopics = [];

  cleanSentences.forEach((s) => {
    if (decisionRe.test(s) && keyDecisions.length < 5) keyDecisions.push(s);
    if (issueRe.test(s) && openIssues.length < 4) openIssues.push(s);
    if (actionRe.test(s) && actionItems.length < 10) {
      actionItems.push({
        task: s,
        pic: extractPICFromSentence(s, attendeesRaw),
        deadline: extractDueDateFromSentence(s),
        done: false
      });
    }
    if (mainTopics.length < 5) mainTopics.push(s);
  });

  if (actionItems.length === 0 && cleanSentences.length > 0) {
    cleanSentences.slice(0, 6).forEach((s) => {
      actionItems.push({
        task: s,
        pic: extractPICFromSentence(s, attendeesRaw),
        deadline: extractDueDateFromSentence(s),
        done: false
      });
    });
  }

  const executiveSummary =
    cleanSentences.slice(0, 3).join(' ') || 'Transkrip rapat berhasil disimpan di Local Storage.';

  const momRows = actionItems.map((a, idx) => ({
    no: String(idx + 1),
    matter: a.task,
    pic: a.pic || '-',
    due: a.deadline || '-'
  }));
  while (momRows.length < 13) {
    momRows.push({ no: '', matter: '', pic: '', due: '' });
  }

  return {
    summary: { executiveSummary, mainTopics, keyDecisions, actionItems, openIssues },
    momRows
  };
}

function answerLocallyWithScoring(note, question) {
  const q = question.toLowerCase();
  const s =
    note.summary ||
    buildSmartLocalSummaryAndMoM(note.transcript, note.momMeta && note.momMeta.attendees).summary;

  if (q.includes('follow-up') || q.includes('draft') || q.includes('email')) {
    return (
      'Subjek: Follow-Up Rapat — ' +
      note.title +
      '\n\nHalo Tim,\n\nRingkasan rapat:\n' +
      (s.executiveSummary || '-') +
      '\n\nDaftar Tugas:\n' +
      ((s.actionItems || [])
        .map((a, i) => `${i + 1}. ${a.task} (PIC: ${a.pic || '-'}, Due: ${a.deadline || '-'})`)
        .join('\n') || '-')
    );
  }
  if (q.includes('keputusan') || q.includes('sepakat') || q.includes('disetujui')) {
    return s.keyDecisions && s.keyDecisions.length
      ? 'Keputusan Rapat:\n' + s.keyDecisions.map((d, i) => `${i + 1}. ${d}`).join('\n')
      : 'Belum terdeteksi kalimat keputusan spesifik. Ringkasan: ' + (s.executiveSummary || '-');
  }
  if (q.includes('tugas') || q.includes('pic') || q.includes('action') || q.includes('tenggat')) {
    return s.actionItems && s.actionItems.length
      ? 'Daftar Action Items & PIC:\n' +
          s.actionItems
            .map((a, i) => `${i + 1}. ${a.task} — PIC: ${a.pic || '-'} (Due: ${a.deadline || '-'})`)
            .join('\n')
      : 'Belum ada action item pada catatan ini.';
  }

  const tokens = q
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 2);
  const candidates = [
    ...String(note.transcript || '').split(/\n+/).filter(Boolean),
    ...(s.actionItems || []).map((a) => `[MoM] ${a.task} (PIC: ${a.pic}, Due: ${a.deadline})`)
  ];
  const scored = candidates
    .map((line) => {
      const low = line.toLowerCase();
      let score = 0;
      tokens.forEach((t) => {
        if (low.includes(t)) score += 1;
      });
      return { line, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  if (scored.length) {
    return 'Hasil pencarian lokal paling relevan:\n• ' + scored.map((x) => x.line).join('\n• ');
  }
  return 'Tidak ditemukan kata kunci persis. Ringkasan utama rapat:\n' + (s.executiveSummary || '-');
}

// ==================== 4. AUDIO DECODER 16KHZ MONO (ANTI-OOM) ====================
async function decodeAudioTo16kMonoFloat32(blob) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) throw new Error('AudioContext tidak didukung browser ini.');
  let audioCtx = null;
  try {
    try {
      audioCtx = new AudioCtx({ sampleRate: 16000 });
    } catch (e) {
      audioCtx = new AudioCtx();
    }
    const arrayBuf = await blob.arrayBuffer();
    let decoded = await audioCtx.decodeAudioData(arrayBuf);
    const durationSec = decoded.duration || 0;

    let mono;
    if (decoded.numberOfChannels > 1) {
      const len = decoded.length;
      const ch0 = decoded.getChannelData(0);
      const ch1 = decoded.getChannelData(1);
      mono = new Float32Array(len);
      for (let i = 0; i < len; i++) mono[i] = (ch0[i] + ch1[i]) * 0.5;
    } else {
      mono = new Float32Array(decoded.getChannelData(0));
    }
    const origRate = decoded.sampleRate || 16000;
    decoded = null;

    if (origRate !== 16000) {
      const ratio = origRate / 16000;
      const newLen = Math.max(1, Math.floor(mono.length / ratio));
      const resampled = new Float32Array(newLen);
      for (let i = 0; i < newLen; i++) {
        resampled[i] = mono[Math.min(mono.length - 1, Math.floor(i * ratio))];
      }
      mono = resampled;
    }
    return { samples: mono, durationSec };
  } finally {
    if (audioCtx) {
      try {
        await audioCtx.close();
      } catch (e) {}
    }
  }
}

// ==================== 5. EXACT A4 FORMAT MOM DOCUMENT COMPONENT ====================
function MoMA4Document({
  meta,
  rows,
  editable = true,
  zoom100 = false,
  onMetaChange,
  onRowChange,
  paperId = 'mom-a4-paper'
}) {
  const viewportRef = useRef(null);
  const paperRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [scaledHeight, setScaledHeight] = useState(1123);

  const attendeesList = useMemo(() => parseAttendeesList(meta?.attendees || ''), [meta?.attendees]);
  const half = Math.max(7, Math.ceil(attendeesList.length / 2));
  const paddedRows = useMemo(() => {
    const list = Array.isArray(rows) ? [...rows] : [];
    while (list.length < 13) list.push({ no: '', matter: '', pic: '', due: '' });
    return list;
  }, [rows]);

  const recalcScale = useCallback(() => {
    const vp = viewportRef.current;
    const paper = paperRef.current;
    if (!vp || !paper) return;
    if (zoom100) {
      setScale(1);
      setScaledHeight(paper.offsetHeight || 1123);
    } else {
      const availW = Math.max(240, vp.clientWidth - 20);
      const nextScale = Math.min(1, availW / 794);
      setScale(nextScale);
      setScaledHeight(Math.ceil((paper.offsetHeight || 1123) * nextScale));
    }
  }, [zoom100]);

  useEffect(() => {
    const t = setTimeout(recalcScale, 40);
    window.addEventListener('resize', recalcScale);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', recalcScale);
    };
  }, [recalcScale, paddedRows.length, attendeesList.length]);

  const handleMetaBlur = (field, e) => {
    if (!editable || !onMetaChange) return;
    const val = e.currentTarget.innerText.replace(/^:\s*/, '').trim();
    onMetaChange({ ...meta, [field]: val });
  };

  const handleCellBlur = (rowIdx, field, e) => {
    if (!editable || !onRowChange) return;
    const next = paddedRows.map((r, i) =>
      i === rowIdx ? { ...r, [field]: e.currentTarget.innerText.trim() } : r
    );
    onRowChange(next);
  };

  return (
    <div
      ref={viewportRef}
      className={`w-full bg-slate-300 rounded-xl p-2.5 mb-3 ${zoom100 ? 'overflow-x-auto' : 'overflow-hidden'}`}
    >
      <div style={{ position: 'relative', width: '100%', height: scaledHeight + 'px' }}>
        <div
          id={paperId}
          ref={paperRef}
          className="mom-a4-paper"
          style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}
        >
          {/* Header Proyek Baris 1 & 2 (Rata Kiri) */}
          <div
            className="mom-project-title"
            contentEditable={editable}
            suppressContentEditableWarning
            onBlur={(e) => handleMetaBlur('project', e)}
          >
            {meta?.project || 'PROJECT NAME'}
          </div>
          <div
            className="mom-meeting-subtitle"
            contentEditable={editable}
            suppressContentEditableWarning
            onBlur={(e) => handleMetaBlur('subtitle', e)}
          >
            {meta?.subtitle || 'MOM Weekly Coordination Meeting'}
          </div>

          {/* Tabel Metadata & Peserta: 18.5% | 24.5% | 16.25% | 24.5% | 16.25% */}
          <table className="mom-meta-table">
            <colgroup>
              <col style={{ width: '18.5%' }} />
              <col style={{ width: '24.5%' }} />
              <col style={{ width: '16.25%' }} />
              <col style={{ width: '24.5%' }} />
              <col style={{ width: '16.25%' }} />
            </colgroup>
            <tbody>
              <tr>
                <td>Date</td>
                <td
                  colSpan={4}
                  contentEditable={editable}
                  suppressContentEditableWarning
                  onBlur={(e) => handleMetaBlur('date', e)}
                >
                  :&nbsp;&nbsp;<strong>{meta?.date || '-'}</strong>
                </td>
              </tr>
              <tr>
                <td>Time</td>
                <td
                  colSpan={4}
                  contentEditable={editable}
                  suppressContentEditableWarning
                  onBlur={(e) => handleMetaBlur('time', e)}
                >
                  :&nbsp;&nbsp;{meta?.time || '-'}
                </td>
              </tr>
              <tr>
                <td>Location</td>
                <td
                  colSpan={4}
                  contentEditable={editable}
                  suppressContentEditableWarning
                  onBlur={(e) => handleMetaBlur('location', e)}
                >
                  :&nbsp;&nbsp;{meta?.location || '-'}
                </td>
              </tr>
              {Array.from({ length: half }).map((_, i) => {
                const left = attendeesList[i] || { name: '', org: '' };
                const right = attendeesList[i + half] || { name: '', org: '' };
                const leftText = left.name ? `${i + 1}. ${left.name}` : '';
                const rightText = right.name ? `${i + half + 1}. ${right.name}` : '';
                return (
                  <tr key={i}>
                    {i === 0 && (
                      <td rowSpan={half} style={{ fontWeight: 400 }}>
                        Attendees
                        <br />
                        In person
                      </td>
                    )}
                    <td className="no-right-border" contentEditable={editable} suppressContentEditableWarning>
                      {i === 0 ? ':\u00A0\u00A0' : '\u00A0\u00A0\u00A0'}
                      {leftText}
                    </td>
                    <td className="no-left-border" contentEditable={editable} suppressContentEditableWarning>
                      {left.org}
                    </td>
                    <td className="no-right-border" contentEditable={editable} suppressContentEditableWarning>
                      {rightText}
                    </td>
                    <td className="no-left-border" contentEditable={editable} suppressContentEditableWarning>
                      {right.org}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Tabel Utama Diskusi: 7% | 53% | 19% | 21% */}
          <table className="mom-discussion-table">
            <colgroup>
              <col style={{ width: '7%' }} />
              <col style={{ width: '53%' }} />
              <col style={{ width: '19%' }} />
              <col style={{ width: '21%' }} />
            </colgroup>
            <thead>
              <tr>
                <th>No</th>
                <th>Matter in Discussion</th>
                <th>PIC</th>
                <th>Due Date</th>
              </tr>
            </thead>
            <tbody>
              {paddedRows.map((row, idx) => (
                <tr key={idx}>
                  <td
                    contentEditable={editable}
                    suppressContentEditableWarning
                    onBlur={(e) => handleCellBlur(idx, 'no', e)}
                  >
                    {row.no}
                  </td>
                  <td
                    contentEditable={editable}
                    suppressContentEditableWarning
                    onBlur={(e) => handleCellBlur(idx, 'matter', e)}
                  >
                    {row.matter}
                  </td>
                  <td
                    contentEditable={editable}
                    suppressContentEditableWarning
                    onBlur={(e) => handleCellBlur(idx, 'pic', e)}
                  >
                    {row.pic}
                  </td>
                  <td
                    contentEditable={editable}
                    suppressContentEditableWarning
                    onBlur={(e) => handleCellBlur(idx, 'due', e)}
                  >
                    {row.due}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mom-page-footer">Page 1</div>
        </div>
      </div>
    </div>
  );
}

// ==================== 6. MAIN REACT APPLICATION ====================
export default function App() {
  const isContentUri =
    typeof window !== 'undefined' &&
    (window.location.protocol === 'content:' ||
      window.location.protocol === 'file:' ||
      window.location.origin === 'null');

  // Navigation & UI State
  const [activeView, setActiveView] = useState('home');
  const [currentNoteId, setCurrentNoteId] = useState(null);
  const [detailTab, setDetailTab] = useState('mom');
  const [categoryFilter, setCategoryFilter] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [trSearchQuery, setTrSearchQuery] = useState('');
  const [momZoom100, setMomZoom100] = useState(false);
  const [showContentUriBanner, setShowContentUriBanner] = useState(false);
  const [autoSaveText, setAutoSaveText] = useState('💾 Tersimpan di Local Storage');
  const [storageKB, setStorageKB] = useState(1);

  // Core Persisted State
  const [notes, setNotes] = useState([]);
  const [settings, setSettings] = useState({
    defaultProject: 'AZUR BALI - INTERIOR BUNGALOW 9',
    whisperModel: 'Xenova/whisper-tiny',
    whisperLang: 'indonesian'
  });
  const [customTplHeader, setCustomTplHeader] = useState('');
  const [savedCheckpoint, setSavedCheckpoint] = useState(null);

  // Active Process Banner State
  const [activeProcess, setActiveProcess] = useState({
    running: false,
    title: '',
    sub: '',
    pct: 0,
    canCancel: false
  });
  const abortCtrlRef = useRef(null);

  // Whisper On-Device State
  const [whisperInstalled, setWhisperInstalled] = useState(false);
  const [whisperInstalling, setWhisperInstalling] = useState(false);
  const [whisperCacheMB, setWhisperCacheMB] = useState(0);
  const [whisperProgress, setWhisperProgress] = useState(null);
  const [whisperDiag, setWhisperDiag] = useState(null);
  const whisperPipelineRef = useRef(null);
  const whisperLoadedModelRef = useRef(null);

  // Modals & Sheets State
  const [showNewSheet, setShowNewSheet] = useState(false);
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [showManualModal, setShowManualModal] = useState(false);
  const [showEditTrModal, setShowEditTrModal] = useState(false);
  const [showMoMEditModal, setShowMoMEditModal] = useState(false);
  const [confirmModal, setConfirmModal] = useState(null);
  const [toasts, setToasts] = useState([]);

  // Form States
  const [manualForm, setManualForm] = useState({ title: '', category: 'Rapat', text: '' });
  const [editTrText, setEditTrText] = useState('');
  const [momEditForm, setMomEditForm] = useState(getSampleMeta());
  const [askInput, setAskInput] = useState('');

  // Recording State & Refs
  const [recSeconds, setRecSeconds] = useState(0);
  const [recPaused, setRecPaused] = useState(false);
  const [recLiveText, setRecLiveText] = useState('Menunggu suara...');
  const mediaRecorderRef = useRef(null);
  const recStreamRef = useRef(null);
  const recChunksRef = useRef([]);
  const recTimerRef = useRef(null);
  const recStartRef = useRef(0);
  const recPausedMsRef = useRef(0);
  const recPauseStartRef = useRef(0);
  const recLiveFinalRef = useRef('');
  const speechRecRef = useRef(null);
  const recAudioCtxRef = useRef(null);
  const recWaveRafRef = useRef(null);
  const waveCanvasRef = useRef(null);
  const audioFileInputRef = useRef(null);
  const backupFileInputRef = useRef(null);
  const customTplInputRef = useRef(null);

  // ==================== TOASTS ====================
  const showToast = useCallback((msg, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, msg, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  // ==================== PERSISTENCE HELPERS ====================
  const persistNotes = useCallback(
    (nextNotes) => {
      setNotes(nextNotes);
      safeLocalStorage.set(LS_KEYS.NOTES, JSON.stringify(nextNotes), () =>
        showToast('Local Storage hampir penuh! Ekspor cadangan JSON.', 'warning')
      );
      setStorageKB(safeLocalStorage.getUsageKB());
      setAutoSaveText('💾 Menyimpan...');
      setTimeout(() => setAutoSaveText('💾 Tersimpan di Local Storage'), 350);
    },
    [showToast]
  );

  const persistSettings = useCallback((nextSettings) => {
    setSettings(nextSettings);
    safeLocalStorage.set(LS_KEYS.SETTINGS, JSON.stringify(nextSettings));
    setStorageKB(safeLocalStorage.getUsageKB());
  }, []);

  const saveCheckpoint = useCallback((job) => {
    const payload = { ...job, updatedAt: Date.now() };
    safeLocalStorage.set(LS_KEYS.ACTIVE_JOB, JSON.stringify(payload));
    setSavedCheckpoint(payload);
    setStorageKB(safeLocalStorage.getUsageKB());
  }, []);

  const clearCheckpoint = useCallback(() => {
    safeLocalStorage.remove(LS_KEYS.ACTIVE_JOB);
    setSavedCheckpoint(null);
    setStorageKB(safeLocalStorage.getUsageKB());
  }, []);

  // ==================== WHISPER CACHE CHECK & LOADER ====================
  const checkWhisperCache = useCallback(async (modelId) => {
    let found = false;
    let totalBytes = 0;
    try {
      if ('caches' in window) {
        const cache = await caches.open('transformers-cache');
        const keys = await cache.keys();
        const slug = modelId.toLowerCase();
        for (const req of keys) {
          const url = (req.url || '').toLowerCase();
          if (url.includes(slug) || url.includes('whisper')) {
            found = true;
            try {
              const resp = await cache.match(req);
              const cl = resp?.headers?.get('content-length');
              if (cl) totalBytes += parseInt(cl, 10) || 0;
            } catch (e) {}
          }
        }
      }
    } catch (e) {}

    const flag = safeLocalStorage.get('notula_whisper_ok_' + modelId) === '1';
    const isInstalled = found || flag || whisperLoadedModelRef.current === modelId;
    setWhisperInstalled(isInstalled);
    setWhisperCacheMB(
      totalBytes > 0
        ? Math.round((totalBytes / (1024 * 1024)) * 10) / 10
        : isInstalled
        ? modelId.includes('base')
          ? 75
          : 40
        : 0
    );
    return isInstalled;
  }, []);

  const ensureWhisperLoaded = useCallback(async (modelId, onProg) => {
    if (whisperPipelineRef.current && whisperLoadedModelRef.current === modelId) {
      return whisperPipelineRef.current;
    }
    const transformers = await import(/* @vite-ignore */ TRANSFORMERS_CDN);
    transformers.env.allowLocalModels = false;
    transformers.env.useBrowserCache = 'caches' in window;
    if (transformers.env.backends?.onnx?.wasm) {
      transformers.env.backends.onnx.wasm.numThreads = 1;
    }
    const progress_callback = (p) => {
      if (!p || !onProg) return;
      const file = String(p.file || 'model').split('/').pop();
      const pct =
        typeof p.progress === 'number'
          ? Math.round(p.progress)
          : p.total
          ? Math.round((p.loaded / p.total) * 100)
          : 10;
      const loadedMB = p.loaded ? p.loaded / (1024 * 1024) : 0;
      const totalMB = p.total ? p.total / (1024 * 1024) : 0;
      onProg({ file, pct, loadedMB, totalMB });
    };

    let pipe;
    try {
      pipe = await transformers.pipeline('automatic-speech-recognition', modelId, {
        dtype: 'q8',
        device: 'wasm',
        progress_callback
      });
    } catch (errQ8) {
      pipe = await transformers.pipeline('automatic-speech-recognition', modelId, {
        device: 'wasm',
        progress_callback
      });
    }
    whisperPipelineRef.current = pipe;
    whisperLoadedModelRef.current = modelId;
    return pipe;
  }, []);

  // ==================== BOOT INITIALIZATION ====================
  useEffect(() => {
    const ok = safeLocalStorage.test();
    if (isContentUri || !ok) setShowContentUriBanner(true);

    let loadedSettings = {
      defaultProject: 'AZUR BALI - INTERIOR BUNGALOW 9',
      whisperModel: 'Xenova/whisper-tiny',
      whisperLang: 'indonesian'
    };
    const rawSet = safeLocalStorage.get(LS_KEYS.SETTINGS);
    if (rawSet) {
      try {
        loadedSettings = { ...loadedSettings, ...JSON.parse(rawSet) };
      } catch (e) {}
    }
    setSettings(loadedSettings);

    const rawTpl = safeLocalStorage.get(LS_KEYS.CUSTOM_TPL);
    if (rawTpl) setCustomTplHeader(rawTpl);

    const rawJob = safeLocalStorage.get(LS_KEYS.ACTIVE_JOB);
    if (rawJob) {
      try {
        setSavedCheckpoint(JSON.parse(rawJob));
      } catch (e) {}
    }

    let loadedNotes = [];
    const rawNotes = safeLocalStorage.get(LS_KEYS.NOTES);
    if (rawNotes) {
      try {
        const parsed = JSON.parse(rawNotes);
        if (Array.isArray(parsed)) loadedNotes = parsed;
      } catch (e) {}
    }
    if (loadedNotes.length === 0) {
      loadedNotes = [createSampleNote()];
      safeLocalStorage.set(LS_KEYS.NOTES, JSON.stringify(loadedNotes));
    }
    setNotes(loadedNotes);
    setStorageKB(safeLocalStorage.getUsageKB());
    checkWhisperCache(loadedSettings.whisperModel);
  }, [checkWhisperCache, isContentUri]);

  // ==================== WHISPER ACTIONS ====================
  const handleInstallWhisper = async () => {
    if (whisperInstalling) return;
    setWhisperInstalling(true);
    setActiveProcess({
      running: true,
      title: 'Menginstal Mesin Whisper...',
      sub: 'Menyiapkan cache lokal HP...',
      pct: 5,
      canCancel: false
    });
    try {
      await ensureWhisperLoaded(settings.whisperModel, (prog) => {
        setWhisperProgress(prog);
        setActiveProcess({
          running: true,
          title: 'Menginstal Mesin Whisper...',
          sub: `${prog.file} (${prog.pct}%)`,
          pct: prog.pct,
          canCancel: false
        });
      });
      safeLocalStorage.set('notula_whisper_ok_' + settings.whisperModel, '1');
      await checkWhisperCache(settings.whisperModel);
      setWhisperDiag({
        ok: true,
        text: `✅ ${settings.whisperModel} terpasang di cache HP (ONNX WASM 1-Thread q8).`
      });
      showToast('Mesin Whisper berhasil terpasang & siap offline!', 'success');
    } catch (err) {
      setWhisperDiag({
        ok: false,
        text: `❌ Gagal instalasi: ${err.message}. Gunakan Live Caption atau Tempel Manual 100% lokal.`
      });
      showToast('Gagal instal Whisper: ' + err.message, 'error');
    } finally {
      setWhisperInstalling(false);
      setWhisperProgress(null);
      setActiveProcess({ running: false, title: '', sub: '', pct: 0, canCancel: false });
    }
  };

  const handleTestWhisper = async () => {
    setActiveProcess({
      running: true,
      title: 'Menguji Mesin Whisper...',
      sub: 'Tes inferensi lokal 1 detik...',
      pct: 40,
      canCancel: false
    });
    try {
      const t0 = performance.now();
      const pipe = await ensureWhisperLoaded(settings.whisperModel, (prog) => setWhisperProgress(prog));
      const opts = { task: 'transcribe' };
      if (settings.whisperLang !== 'auto') opts.language = settings.whisperLang;
      await pipe(new Float32Array(16000), opts);
      const ms = Math.round(performance.now() - t0);
      safeLocalStorage.set('notula_whisper_ok_' + settings.whisperModel, '1');
      await checkWhisperCache(settings.whisperModel);
      setWhisperDiag({ ok: true, text: `✅ Mesin Whisper sehat! (${settings.whisperModel}, ${ms} ms).` });
      showToast(`Uji Mesin Whisper berhasil (${ms} ms)!`, 'success');
    } catch (err) {
      setWhisperDiag({ ok: false, text: '❌ Uji gagal: ' + err.message });
    } finally {
      setWhisperProgress(null);
      setActiveProcess({ running: false, title: '', sub: '', pct: 0, canCancel: false });
    }
  };

  const handleClearWhisperCache = () => {
    setConfirmModal({
      title: 'Hapus Cache Model Whisper?',
      msg: 'File model Whisper di cache HP akan dihapus. Catatan Anda di Local Storage tetap aman.',
      onConfirm: async () => {
        setConfirmModal(null);
        try {
          if ('caches' in window) await caches.delete('transformers-cache');
        } catch (e) {}
        safeLocalStorage.remove('notula_whisper_ok_Xenova/whisper-tiny');
        safeLocalStorage.remove('notula_whisper_ok_Xenova/whisper-base');
        whisperPipelineRef.current = null;
        whisperLoadedModelRef.current = null;
        setWhisperInstalled(false);
        setWhisperCacheMB(0);
        showToast('Cache model Whisper dihapus.', 'info');
      }
    });
  };

  // ==================== AUDIO -> WHISPER -> CHECKPOINT -> MOM A4 PIPELINE ====================
  const runLocalTranscriptionPipeline = async (baseNote, audioBlob, fallbackLiveText) => {
    const ctrl = new AbortController();
    abortCtrlRef.current = ctrl;
    setActiveProcess({
      running: true,
      title: 'Memproses 100% Lokal...',
      sub: 'Disimpan ke Local Storage',
      pct: 5,
      canCancel: true
    });

    let finalNote = { ...baseNote };
    try {
      if (audioBlob) {
        let pipe = null;
        try {
          setActiveProcess({
            running: true,
            title: 'Menyiapkan Mesin Whisper...',
            sub: `Memuat ${settings.whisperModel}...`,
            pct: 12,
            canCancel: true
          });
          pipe = await ensureWhisperLoaded(settings.whisperModel, (prog) => {
            setWhisperProgress(prog);
            setActiveProcess({
              running: true,
              title: 'Mengunduh Model Whisper...',
              sub: `${prog.file} (${prog.pct}%)`,
              pct: prog.pct,
              canCancel: true
            });
          });
          safeLocalStorage.set('notula_whisper_ok_' + settings.whisperModel, '1');
          setWhisperInstalled(true);
          setWhisperProgress(null);
        } catch (wErr) {
          showToast('Whisper tidak tersedia, menggunakan fallback lokal.', 'warning');
        }

        if (pipe) {
          if (ctrl.signal.aborted) throw new DOMException('Dibatalkan', 'AbortError');
          setActiveProcess({
            running: true,
            title: 'Mendekode Audio 16kHz Mono...',
            sub: 'Hemat RAM Android',
            pct: 20,
            canCancel: true
          });
          const decoded = await decodeAudioTo16kMonoFloat32(audioBlob);
          if (decoded.durationSec > 0 && !finalNote.audioDuration) {
            finalNote.audioDuration = Math.round(decoded.durationSec);
          }

          const CHUNK_SAMPLES = 16000 * 28;
          const totalSamples = decoded.samples.length;
          const totalSegs = Math.max(1, Math.ceil(totalSamples / CHUNK_SAMPLES));
          const lines = [];

          for (let i = 0; i < totalSegs; i++) {
            if (ctrl.signal.aborted) throw new DOMException('Dibatalkan', 'AbortError');
            const start = i * CHUNK_SAMPLES;
            const end = Math.min(totalSamples, start + CHUNK_SAMPLES);
            const chunk = decoded.samples.subarray(start, end);
            const offsetStr = fmtTime(i * 28);
            const pct = Math.min(88, 22 + Math.round(((i + 1) / totalSegs) * 65));

            setActiveProcess({
              running: true,
              title: `Whisper Lokal: Segmen ${i + 1}/${totalSegs}`,
              sub: `Disimpan ke Local Storage • ${offsetStr}`,
              pct,
              canCancel: true
            });

            const opts = { task: 'transcribe' };
            if (settings.whisperLang !== 'auto') opts.language = settings.whisperLang;
            const out = await pipe(chunk, opts);
            const text = (out?.text || '').trim();
            if (text) lines.push(`[${offsetStr}] Pembicara 1: ${text}`);

            saveCheckpoint({
              noteId: finalNote.id,
              title: finalNote.title,
              category: finalNote.category,
              audioDuration: finalNote.audioDuration,
              completedSegs: i + 1,
              totalSegs,
              transcript: lines.join('\n')
            });

            if (i < totalSegs - 1) await new Promise((r) => setTimeout(r, 60));
          }

          finalNote.transcript = lines.length
            ? lines.join('\n')
            : fallbackLiveText || '[00:00] Pembicara 1: (Tidak ada suara terdeteksi).';
          finalNote.engineUsed = 'Whisper Lokal';
        } else {
          finalNote.transcript =
            fallbackLiveText ||
            '[00:00] Pembicara 1: (Audio diimpor tanpa Whisper — silakan edit transkrip manual).';
          finalNote.engineUsed = fallbackLiveText ? 'Live Caption Lokal' : 'Manual Lokal';
        }
      }

      setActiveProcess({
        running: true,
        title: 'Membuat Ringkasan & MoM A4...',
        sub: 'Mesin NLP Lokal (< 50ms)',
        pct: 95,
        canCancel: false
      });

      const momMeta = finalNote.momMeta || {
        project: (settings.defaultProject || finalNote.title || 'NOTULA RAPAT').toUpperCase(),
        subtitle: 'MOM Weekly Coordination Meeting',
        date: new Date(finalNote.createdAt || Date.now()).toLocaleDateString('en-GB', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        }),
        time: '15:00 – 16:30 WITA',
        location: 'Site Office BTID Meeting Room A',
        attendees: ''
      };
      const nlp = buildSmartLocalSummaryAndMoM(finalNote.transcript, momMeta.attendees);
      finalNote = { ...finalNote, momMeta, summary: nlp.summary, momRows: nlp.momRows };

      setNotes((prev) => {
        const next = [finalNote, ...prev.filter((n) => n.id !== finalNote.id)];
        safeLocalStorage.set(LS_KEYS.NOTES, JSON.stringify(next));
        setStorageKB(safeLocalStorage.getUsageKB());
        return next;
      });
      clearCheckpoint();
      setCurrentNoteId(finalNote.id);
      setDetailTab('mom');
      setActiveView('detail');
      showToast('Selesai! Disimpan 100% di Local Storage.', 'success');
    } catch (err) {
      if (err && err.name !== 'AbortError') {
        showToast('Proses terhenti: ' + err.message, 'error');
      }
    } finally {
      abortCtrlRef.current = null;
      setWhisperProgress(null);
      setActiveProcess({ running: false, title: '', sub: '', pct: 0, canCancel: false });
    }
  };

  // ==================== RECORDING STUDIO (32 KBPS + LIVE CAPTION) ====================
  const cleanupRecording = useCallback(() => {
    if (recTimerRef.current) {
      clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    if (recWaveRafRef.current) {
      cancelAnimationFrame(recWaveRafRef.current);
      recWaveRafRef.current = null;
    }
    if (speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch (e) {}
      speechRecRef.current = null;
    }
    if (recAudioCtxRef.current) {
      try {
        recAudioCtxRef.current.close();
      } catch (e) {}
      recAudioCtxRef.current = null;
    }
    if (recStreamRef.current) {
      recStreamRef.current.getTracks().forEach((t) => t.stop());
      recStreamRef.current = null;
    }
  }, []);

  const openRecordStudio = async () => {
    setShowNewSheet(false);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('Mikrofon tidak tersedia. Gunakan Impor Audio atau Tempel Manual.', 'error');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recStreamRef.current = stream;
      const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      const chosenMime =
        window.MediaRecorder && MediaRecorder.isTypeSupported
          ? mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || ''
          : '';
      const opts = { audioBitsPerSecond: 32000 };
      if (chosenMime) opts.mimeType = chosenMime;
      let mr;
      try {
        mr = new MediaRecorder(stream, opts);
      } catch (e) {
        mr = chosenMime ? new MediaRecorder(stream, { mimeType: chosenMime }) : new MediaRecorder(stream);
      }
      mediaRecorderRef.current = mr;
      recChunksRef.current = [];
      recLiveFinalRef.current = '';
      recStartRef.current = Date.now();
      recPausedMsRef.current = 0;
      setRecSeconds(0);
      setRecPaused(false);
      setRecLiveText('Mendengarkan...');

      mr.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) recChunksRef.current.push(e.data);
      };
      mr.start(2000);
      setShowRecordModal(true);

      // Lightweight Waveform (dpr <= 1.5)
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        const actx = new AudioCtx();
        recAudioCtxRef.current = actx;
        const src = actx.createMediaStreamSource(stream);
        const analyser = actx.createAnalyser();
        analyser.fftSize = 128;
        src.connect(analyser);
        const dataArr = new Uint8Array(analyser.frequencyBinCount);

        const draw = () => {
          recWaveRafRef.current = requestAnimationFrame(draw);
          const canvas = waveCanvasRef.current;
          if (!canvas) return;
          const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
          const cssW = canvas.clientWidth || 320;
          const cssH = 58;
          if (canvas.width !== Math.round(cssW * dpr)) {
            canvas.width = Math.round(cssW * dpr);
            canvas.height = Math.round(cssH * dpr);
          }
          const ctx = canvas.getContext('2d');
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          analyser.getByteTimeDomainData(dataArr);
          ctx.fillStyle = '#F1F5F9';
          ctx.fillRect(0, 0, cssW, cssH);
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#01875F';
          ctx.beginPath();
          const sliceW = cssW / dataArr.length;
          let x = 0;
          for (let i = 0; i < dataArr.length; i++) {
            const y = ((dataArr[i] / 128.0) * cssH) / 2;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
            x += sliceW;
          }
          ctx.lineTo(cssW, cssH / 2);
          ctx.stroke();
        };
        draw();
      } catch (e) {}

      // Web Speech API Live Caption
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRec) {
        try {
          const sr = new SpeechRec();
          sr.lang = settings.whisperLang === 'english' ? 'en-US' : 'id-ID';
          sr.continuous = true;
          sr.interimResults = true;
          sr.onresult = (ev) => {
            let interim = '';
            for (let i = ev.resultIndex; i < ev.results.length; i++) {
              const txt = ev.results[i][0].transcript;
              if (ev.results[i].isFinal) {
                const elapsed = Math.floor((Date.now() - recStartRef.current - recPausedMsRef.current) / 1000);
                recLiveFinalRef.current += `[${fmtTime(elapsed)}] Pembicara 1: ${txt.trim()}\n`;
                saveCheckpoint({
                  title: 'Rekaman Live ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
                  category: 'Memo Suara',
                  completedSegs: 1,
                  totalSegs: 1,
                  transcript: recLiveFinalRef.current.trim()
                });
              } else {
                interim += txt;
              }
            }
            setRecLiveText((recLiveFinalRef.current + interim).trim() || 'Mendengarkan...');
          };
          sr.start();
          speechRecRef.current = sr;
        } catch (e) {}
      } else {
        setRecLiveText('Live Caption tidak didukung browser ini (audio tetap direkam untuk Whisper Lokal).');
      }

      recTimerRef.current = setInterval(() => {
        if (recPauseStartRef.current) return;
        setRecSeconds(Math.floor((Date.now() - recStartRef.current - recPausedMsRef.current) / 1000));
      }, 500);
    } catch (e) {
      showToast('Izin mikrofon ditolak atau tidak tersedia.', 'error');
    }
  };

  const togglePauseRecording = () => {
    const mr = mediaRecorderRef.current;
    if (!mr) return;
    if (!recPaused) {
      setRecPaused(true);
      recPauseStartRef.current = Date.now();
      try { mr.pause(); } catch (e) {}
    } else {
      setRecPaused(false);
      recPausedMsRef.current += Date.now() - recPauseStartRef.current;
      recPauseStartRef.current = 0;
      try { mr.resume(); } catch (e) {}
    }
  };

  const cancelRecording = () => {
    const mr = mediaRecorderRef.current;
    if (mr && mr.state !== 'inactive') {
      mr.onstop = null;
      try { mr.stop(); } catch (e) {}
    }
    recChunksRef.current = [];
    cleanupRecording();
    setShowRecordModal(false);
  };

  const stopAndProcessRecording = (useLiveOnly) => {
    const mr = mediaRecorderRef.current;
    if (!mr) return;
    const dur = Math.max(1, recSeconds);
    mr.onstop = async () => {
      const mime = (mr.mimeType || 'audio/webm').split(';')[0];
      let blob = new Blob(recChunksRef.current, { type: mime });
      recChunksRef.current = [];
      cleanupRecording();
      setShowRecordModal(false);

      const newNote = {
        id: 'note_' + Date.now(),
        title: 'Rekaman Rapat ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        category: 'Memo Suara',
        createdAt: Date.now(),
        audioDuration: dur,
        transcript: recLiveFinalRef.current.trim(),
        engineUsed: useLiveOnly ? 'Live Caption Lokal' : 'Whisper Lokal',
        chatHistory: []
      };
      await runLocalTranscriptionPipeline(newNote, useLiveOnly ? null : blob, recLiveFinalRef.current.trim());
      blob = null;
    };
    try { mr.stop(); } catch (e) { cleanupRecording(); setShowRecordModal(false); }
  };

  // ==================== AUDIO IMPORT & MANUAL NOTE ====================
  const handleAudioImport = async (e) => {
    let file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    const newNote = {
      id: 'note_' + Date.now(),
      title: file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ') || 'Audio Impor',
      category: 'Rapat',
      createdAt: Date.now(),
      audioDuration: 0,
      transcript: '',
      engineUsed: 'Whisper Lokal',
      chatHistory: []
    };
    await runLocalTranscriptionPipeline(newNote, file, '');
    file = null;
  };

  const submitManualNote = () => {
    if (!manualForm.text.trim()) {
      showToast('Silakan tempel isi transkrip terlebih dahulu.', 'warning');
      return;
    }
    const momMeta = {
      project: (settings.defaultProject || manualForm.title || 'NOTULA RAPAT').toUpperCase(),
      subtitle: 'MOM Weekly Coordination Meeting',
      date: new Date().toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }),
      time: '15:00 – 16:30 WITA',
      location: 'Site Office BTID Meeting Room A',
      attendees: ''
    };
    const nlp = buildSmartLocalSummaryAndMoM(manualForm.text, '');
    const newNote = {
      id: 'note_' + Date.now(),
      title: manualForm.title.trim() || 'Catatan Rapat Manual',
      category: manualForm.category,
      createdAt: Date.now(),
      audioDuration: 0,
      transcript: manualForm.text.trim(),
      summary: nlp.summary,
      momMeta,
      momRows: nlp.momRows,
      engineUsed: 'Manual Lokal',
      chatHistory: []
    };
    persistNotes([newNote, ...notes]);
    setShowManualModal(false);
    setManualForm({ title: '', category: 'Rapat', text: '' });
    setCurrentNoteId(newNote.id);
    setDetailTab('mom');
    setActiveView('detail');
    showToast('Ringkasan & MoM A4 dibuat instan di Local Storage!', 'success');
  };

  // ==================== CURRENT NOTE OPERATIONS ====================
  const currentNote = useMemo(
    () => notes.find((n) => n.id === currentNoteId) || null,
    [notes, currentNoteId]
  );

  const updateCurrentNote = useCallback(
    (updater) => {
      if (!currentNoteId) return;
      const next = notes.map((n) => (n.id === currentNoteId ? updater(n) : n));
      persistNotes(next);
    },
    [currentNoteId, notes, persistNotes]
  );

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((n) => {
      if (categoryFilter !== 'Semua' && n.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        (n.title || '').toLowerCase().includes(q) ||
        (n.transcript || '').toLowerCase().includes(q) ||
        (n.summary?.executiveSummary || '').toLowerCase().includes(q)
      );
    });
  }, [notes, categoryFilter, searchQuery]);

  // ==================== EXPORTS (WORD, MARKDOWN, COPY, WA, JSON) ====================
  const copyTextSafe = (text, msg) => {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(msg || 'Teks disalin ke clipboard.', 'success');
    } catch (e) {
      showToast('Gagal menyalin teks.', 'error');
    }
    document.body.removeChild(ta);
  };

  const exportMoMWord = () => {
    const paper = document.getElementById('mom-a4-paper');
    if (!paper || !currentNote) return;
    const docHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><style>@page{size:A4 portrait;margin:15mm;}body{font-family:Arial,sans-serif;font-size:10pt;color:#000;}table{border-collapse:collapse;width:100%;table-layout:fixed;}th,td{border:1px solid #222;padding:4px 6px;vertical-align:top;}th{background:#39c63d;font-weight:bold;text-align:center;}.no-right-border{border-right:none;}.no-left-border{border-left:none;}.mom-project-title{font-size:14pt;font-weight:bold;text-transform:uppercase;}.mom-meeting-subtitle{font-size:11.5pt;font-weight:bold;margin-bottom:10px;}</style></head><body>${paper.innerHTML}</body></html>`;
    const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (currentNote.title || 'MoM_A4').replace(/[^a-z0-9]/gi, '_') + '.doc';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    showToast('File Word (.doc) A4 diunduh.', 'success');
  };

  const exportMoMMarkdown = () => {
    const paper = document.getElementById('mom-a4-paper');
    if (!paper || !currentNote) return;
    const blob = new Blob([paper.innerText], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (currentNote.title || 'MoM_A4').replace(/[^a-z0-9]/gi, '_') + '.md';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    showToast('File Markdown (.md) diunduh.', 'success');
  };

  const exportBackupJSON = () => {
    const blob = new Blob(
      [JSON.stringify({ exportedAt: Date.now(), settings, notes }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NotulaAI_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    showToast('Backup JSON diunduh.', 'success');
  };

  const importBackupJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        const list = Array.isArray(parsed) ? parsed : parsed.notes || [];
        const merged = [...notes];
        list.forEach((item) => {
          if (item && item.id) {
            const idx = merged.findIndex((x) => x.id === item.id);
            if (idx >= 0) merged[idx] = item;
            else merged.push(item);
          }
        });
        merged.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        persistNotes(merged);
        showToast(`Berhasil restore ${list.length} catatan ke Local Storage.`, 'success');
      } catch (err) {
        showToast('File JSON tidak valid.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const recoverCheckpoint = () => {
    if (!savedCheckpoint) return;
    const momMeta = {
      project: (settings.defaultProject || savedCheckpoint.title || 'NOTULA RAPAT').toUpperCase(),
      subtitle: 'MOM Weekly Coordination Meeting',
      date: new Date().toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }),
      time: '15:00 – 16:30 WITA',
      location: 'Site Office BTID Meeting Room A',
      attendees: ''
    };
    const nlp = buildSmartLocalSummaryAndMoM(savedCheckpoint.transcript || '', '');
    const recovered = {
      id: savedCheckpoint.noteId || 'note_' + Date.now(),
      title: savedCheckpoint.title || 'Catatan Dipulihkan',
      category: savedCheckpoint.category || 'Rapat',
      createdAt: Date.now(),
      audioDuration: savedCheckpoint.audioDuration || 0,
      transcript: savedCheckpoint.transcript || '[00:00] Pembicara 1: (Transkrip kosong).',
      summary: nlp.summary,
      momMeta,
      momRows: nlp.momRows,
      engineUsed: 'Pulih dari Local Storage',
      chatHistory: []
    };
    persistNotes([recovered, ...notes.filter((n) => n.id !== recovered.id)]);
    clearCheckpoint();
    setCurrentNoteId(recovered.id);
    setDetailTab('mom');
    setActiveView('detail');
    showToast('Checkpoint dipulihkan dari Local Storage!', 'success');
  };

  const handleAskSend = (qText) => {
    const q = (qText ?? askInput).trim();
    if (!q || !currentNote) return;
    setAskInput('');
    const ans = answerLocallyWithScoring(currentNote, q);
    updateCurrentNote((n) => ({
      ...n,
      chatHistory: [...(n.chatHistory || []), { role: 'user', text: q }, { role: 'ai', text: ans }]
    }));
  };

  const storagePct = Math.min(100, Math.max(2, Math.round((storageKB / 5000) * 100)));
  const modelSizeLbl = settings.whisperModel.includes('base') ? '~75 MB' : '~40 MB';

  // ==================== RENDER ====================
  return (
    <div className="min-h-screen bg-slate-200 flex justify-center text-slate-800 font-sans">
      {/* Exact A4 MoM & Print Styles (Zero Blur GPU) */}
      <style>{`
        .mom-a4-paper {
          width: 794px;
          min-height: 1123px;
          padding: 36px 40px;
          background: #FFFFFF;
          color: #000000;
          box-shadow: 0 3px 12px rgba(0, 0, 0, 0.14);
          display: flex;
          flex-direction: column;
          font-family: Arial, Helvetica, sans-serif;
          line-height: 1.35;
        }
        .mom-project-title {
          font-size: 14pt;
          font-weight: 700;
          text-align: left;
          text-transform: uppercase;
          color: #000000;
          margin: 0 0 2px 0;
          outline: none;
        }
        .mom-meeting-subtitle {
          font-size: 11.5pt;
          font-weight: 700;
          text-align: left;
          color: #000000;
          margin: 0 0 12px 0;
          outline: none;
        }
        .mom-meta-table {
          width: 100%;
          border-collapse: collapse;
          table-layout: fixed;
          border: 1px solid #222222;
          font-size: 10pt;
          color: #000000;
        }
        .mom-meta-table td {
          border: 1px solid #222222;
          padding: 4px 6px;
          vertical-align: top;
          word-wrap: break-word;
          outline: none;
        }
        .mom-meta-table td.no-right-border { border-right: none !important; }
        .mom-meta-table td.no-left-border { border-left: none !important; }
        .mom-discussion-table {
          width: 100%;
          border-collapse: collapse;
          table-layout: fixed;
          border: 1px solid #222222;
          margin-top: 14px;
          font-size: 10pt;
          color: #000000;
        }
        .mom-discussion-table th {
          border: 1px solid #222222;
          background: #39c63d;
          color: #000000;
          font-weight: 700;
          text-align: center;
          padding: 6px 5px;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        .mom-discussion-table td {
          border: 1px solid #222222;
          padding: 5px 6px;
          vertical-align: top;
          height: 26px;
          word-wrap: break-word;
          outline: none;
        }
        .mom-discussion-table td:first-child { text-align: center; }
        .mom-page-footer {
          margin-top: auto;
          padding-top: 16px;
          text-align: right;
          font-size: 9.5pt;
          color: #000000;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        .css-spinner {
          width: 18px; height: 18px;
          border: 2.5px solid rgba(255,255,255,0.28);
          border-top-color: #34D399;
          border-radius: 50%;
          animation: spin 0.75s linear infinite;
        }
        @media print {
          @page { size: A4 portrait; margin: 10mm; }
          body * { visibility: hidden !important; }
          #mom-a4-paper, #mom-a4-paper * { visibility: visible !important; }
          #mom-a4-paper {
            position: fixed !important; left: 0 !important; top: 0 !important;
            width: 100% !important; min-height: 277mm !important;
            padding: 0 !important; margin: 0 !important;
            box-shadow: none !important; transform: none !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .mom-discussion-table th {
            background: #39c63d !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>

      {/* Main Mobile-First App Shell */}
      <div className="w-full max-w-[480px] min-h-screen bg-[#F4F6F9] flex flex-col relative shadow-xl">
        {/* Sticky Header 60px */}
        <header className="h-[60px] sticky top-0 z-40 bg-white border-b border-slate-200 flex items-center justify-between px-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#01875f] text-white flex items-center justify-center shrink-0">
              <Mic className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[16px] font-extrabold leading-tight text-slate-900">NotulaAI</div>
              <div className="text-[10.5px] font-bold text-slate-500 truncate">
                {isContentUri ? 'Mode File Lokal' : 'Whisper & Local Storage'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveView('local')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11.5px] font-extrabold bg-[#E6F4EF] text-[#016B4B] border border-emerald-200 shrink-0"
          >
            💾 100% Lokal
          </button>
        </header>

        {/* Content:// Notice */}
        {showContentUriBanner && (
          <div className="bg-amber-50 text-amber-900 border-b border-amber-200 px-3 py-2 text-[11.5px] flex items-start justify-between gap-2">
            <div>
              <strong>Mode File Lokal terdeteksi:</strong> Aplikasi otomatis memakai{' '}
              <em>Safe Memory Fallback</em> agar bebas crash. Gunakan Ekspor JSON di tab{' '}
              <strong>Lokal</strong> untuk mencadangkan data.
            </div>
            <button type="button" onClick={() => setShowContentUriBanner(false)} className="font-bold px-1">
              ✕
            </button>
          </div>
        )}

        {/* Active Process Banner */}
        {activeProcess.running && (
          <div
            id="active-process-banner"
            className="sticky top-[60px] z-30 bg-emerald-950 text-white px-3.5 py-2.5 text-xs flex flex-col gap-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="css-spinner shrink-0" />
                <div className="min-w-0">
                  <div className="font-bold truncate">{activeProcess.title}</div>
                  <div className="text-[11px] text-emerald-200 truncate">
                    {activeProcess.sub} ({activeProcess.pct}%)
                  </div>
                </div>
              </div>
              {activeProcess.canCancel && (
                <button
                  type="button"
                  onClick={() => {
                    abortCtrlRef.current?.abort();
                    showToast('Proses dibatalkan. Checkpoint tersimpan di Local Storage.', 'warning');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white/20 text-white font-bold text-[11px] shrink-0"
                >
                  Batal
                </button>
              )}
            </div>
            <div className="w-full h-1 bg-white/20 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-all duration-200"
                style={{ width: `${Math.max(5, Math.min(100, activeProcess.pct))}%` }}
              />
            </div>
          </div>
        )}

        {/* ==================== VIEW 1: BERANDA (CATATAN) ==================== */}
        {activeView === 'home' && (
          <main className="p-3.5 pb-28 flex-1">
            {/* Checkpoint Recovery Banner */}
            {savedCheckpoint && !activeProcess.running && (
              <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3.5 mb-3">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[13px] font-extrabold text-amber-900 flex items-center gap-1">
                    <AlertTriangle className="w-4 h-4" /> Checkpoint Tersimpan di Local Storage
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-100 text-amber-800">
                    Belum Selesai
                  </span>
                </div>
                <p className="text-xs text-amber-900 mb-2.5">
                  <strong>{savedCheckpoint.title}</strong> — Segmen {savedCheckpoint.completedSegs}/
                  {savedCheckpoint.totalSegs}. Pulihkan untuk langsung membuat Ringkasan &amp; MoM A4.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={recoverCheckpoint}
                    className="flex-1 py-2 px-3 rounded-lg bg-amber-600 text-white text-xs font-bold"
                  >
                    ↻ Pulihkan &amp; Buat MoM
                  </button>
                  <button
                    type="button"
                    onClick={clearCheckpoint}
                    className="py-2 px-3 rounded-lg bg-white border border-amber-300 text-amber-900 text-xs font-bold"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            )}

            {/* Kartu Mesin Whisper & Local Storage */}
            <div
              className={`rounded-2xl p-3.5 mb-3 border shadow-sm ${
                whisperInstalled ? 'bg-[#F7FDFB] border-emerald-200' : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[13.5px] font-extrabold text-slate-900">
                  🎙 Mesin Whisper &amp; Local Storage
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                    whisperInstalling
                      ? 'bg-blue-50 text-blue-700 border border-blue-200'
                      : whisperInstalled
                      ? 'bg-[#E6F4EF] text-[#016B4B] border border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}
                >
                  {whisperInstalling ? 'Menginstal...' : whisperInstalled ? '● Whisper Siap' : 'Belum Terpasang'}
                </span>
              </div>
              <p className="text-xs text-slate-600 mb-2.5 leading-relaxed">
                {whisperInstalled ? (
                  <>
                    Model aktif: <strong>{settings.whisperModel}</strong> (~{whisperCacheMB} MB). 100%
                    offline di HP &amp; tersimpan di <strong>Local Storage</strong>.
                  </>
                ) : (
                  <>
                    100% tanpa server Gemini &amp; tanpa API Key. Install Whisper sekali saja untuk
                    transkripsi offline, atau langsung rekam dengan <strong>Live Caption</strong>.
                  </>
                )}
              </p>

              {whisperProgress && (
                <div className="mb-2.5">
                  <div className="flex justify-between text-[11.5px] font-bold text-[#01875f]">
                    <span className="truncate max-w-[75%]">{whisperProgress.file}</span>
                    <span>{whisperProgress.pct}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden my-1">
                    <div
                      className="h-full bg-[#01875f] transition-all"
                      style={{ width: `${whisperProgress.pct}%` }}
                    />
                  </div>
                </div>
              )}

              {whisperInstalled ? (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={openRecordStudio}
                    className="flex-1 py-2 px-3 rounded-xl bg-[#01875f] text-white text-xs font-bold"
                  >
                    🎙 Rekam Sekarang
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveView('local')}
                    className="py-2 px-3 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold"
                  >
                    Kelola Lokal ›
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={whisperInstalling}
                  onClick={handleInstallWhisper}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#01875f] text-white text-sm font-bold disabled:opacity-50"
                >
                  ⬇ Install Mesin Whisper Sekarang ({modelSizeLbl})
                </button>
              )}
            </div>

            {/* Pencarian */}
            <div className="relative mb-3">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul rapat, transkrip, PIC, atau keputusan..."
                className="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-[#01875f]"
              />
            </div>

            {/* 3 Kartu Statistik */}
            <div className="grid grid-cols-3 gap-2 mb-3">
              <div className="bg-white border border-slate-200 rounded-xl p-2.5 text-center">
                <div className="text-[11px] font-semibold text-slate-500">Catatan Lokal</div>
                <div className="text-sm font-extrabold text-slate-900">{notes.length}</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-2.5 text-center">
                <div className="text-[11px] font-semibold text-slate-500">Local Storage</div>
                <div className="text-sm font-extrabold text-[#01875f]">{storageKB} KB</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-2.5 text-center">
                <div className="text-[11px] font-semibold text-slate-500">Mode Proses</div>
                <div className="text-[13px] font-extrabold text-[#01875f]">Offline</div>
              </div>
            </div>

            {/* Filter Kategori */}
            <div className="flex gap-2 overflow-x-auto pb-1 mb-3">
              {['Semua', 'Rapat', 'Proyek', 'Memo Suara', 'Kuliah'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border ${
                    categoryFilter === cat
                      ? 'bg-[#01875f] text-white border-[#01875f]'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Daftar Catatan */}
            {filteredNotes.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-7 text-center text-slate-500 text-sm">
                Belum ada catatan ditemukan. Ketuk tombol <strong>+</strong> di bawah untuk memulai.
              </div>
            ) : (
              filteredNotes.map((n) => (
                <div
                  key={n.id}
                  onClick={() => {
                    setCurrentNoteId(n.id);
                    setDetailTab('mom');
                    setActiveView('detail');
                  }}
                  className="bg-white border border-slate-200 rounded-2xl p-3.5 mb-2.5 shadow-sm cursor-pointer active:border-[#01875f]"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#E6F4EF] text-[#016B4B]">
                        {n.category || 'Rapat'}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-slate-100 text-slate-600">
                        💾 {n.engineUsed || '100% Lokal'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmModal({
                          title: 'Hapus Catatan?',
                          msg: `Catatan "${n.title}" akan dihapus permanen dari Local Storage.`,
                          onConfirm: () => {
                            setConfirmModal(null);
                            persistNotes(notes.filter((x) => x.id !== n.id));
                            showToast('Catatan dihapus dari Local Storage.', 'info');
                          }
                        });
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="text-[15px] font-extrabold text-slate-900 mb-1 leading-snug">
                    {n.title}
                  </div>
                  <div className="text-xs text-slate-500 line-clamp-2 mb-2">
                    {n.summary?.executiveSummary || n.transcript || 'Ketuk untuk membuka Format MoM A4.'}
                  </div>
                  <div className="flex items-center justify-between text-[11.5px] text-slate-500 font-semibold pt-2 border-t border-slate-100">
                    <span>
                      {fmtDateShort(n.createdAt)}
                      {n.audioDuration ? ` • ${fmtTime(n.audioDuration)}` : ''}
                    </span>
                    <span className="text-[#01875f] flex items-center">
                      Buka MoM <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              ))
            )}
          </main>
        )}

        {/* ==================== VIEW 2: TEMPLATE MOM ==================== */}
        {activeView === 'templates' && (
          <main className="p-3.5 pb-28 flex-1">
            <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[15px] font-extrabold">Template MoM Standar A4 (1 Halaman)</span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-[#E6F4EF] text-[#016B4B]">
                  ✓ Default Aktif
                </span>
              </div>
              <div className="text-xs text-slate-500 mb-3">
                Metadata: <strong>18.5% | 24.5% | 16.25% | 24.5% | 16.25%</strong>
                <br />
                Diskusi: <strong>7% (No) | 53% (Matter) | 19% (PIC) | 21% (Due Date)</strong>
              </div>

              <MoMA4Document
                meta={{ ...getSampleMeta(), project: customTplHeader || getSampleMeta().project }}
                rows={getSampleRows()}
                editable={false}
                paperId="tpl-a4-preview"
              />

              <div className="flex gap-2">
                <input
                  ref={customTplInputRef}
                  type="file"
                  accept=".txt,.md,.html"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      const firstLine =
                        String(reader.result || '')
                          .split(/\r?\n/)
                          .map((l) => l.trim())
                          .find(Boolean) || file.name;
                      const hdr = firstLine.slice(0, 80);
                      setCustomTplHeader(hdr);
                      safeLocalStorage.set(LS_KEYS.CUSTOM_TPL, hdr);
                      showToast('Header template kustom disimpan ke Local Storage.', 'success');
                    };
                    reader.readAsText(file);
                  }}
                />
                <button
                  type="button"
                  onClick={() => customTplInputRef.current?.click()}
                  className="flex-1 py-2 px-3 rounded-lg bg-[#01875f] text-white text-xs font-bold"
                >
                  + Unggah Header Kustom
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCustomTplHeader('');
                    safeLocalStorage.remove(LS_KEYS.CUSTOM_TPL);
                    showToast('Template dikembalikan ke standar AZUR BALI.', 'info');
                  }}
                  className="py-2 px-3 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold"
                >
                  ↻ Reset AZUR BALI
                </button>
              </div>
            </div>
          </main>
        )}

        {/* ==================== VIEW 3: LOKAL (LOCAL STORAGE & WHISPER) ==================== */}
        {activeView === 'local' && (
          <main className="p-3.5 pb-28 flex-1 space-y-3">
            {/* Local Storage Monitor */}
            <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[15px] font-extrabold">💾 Manajemen Local Storage</span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#E6F4EF] text-[#016B4B]">
                  {safeLocalStorage.isAvailable() ? 'Local Storage Aktif' : 'Safe Memory Fallback'}
                </span>
              </div>
              <div className="flex justify-between text-xs font-bold text-slate-700">
                <span>
                  {storageKB.toLocaleString('id-ID')} KB / 5.000 KB ({storagePct}%)
                </span>
                <span>{notes.length} Catatan</span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden my-2">
                <div className="h-full bg-[#01875f]" style={{ width: `${storagePct}%` }} />
              </div>
              <p className="text-[11.5px] text-slate-500 mb-3">
                Hanya teks transkrip, ringkasan, tabel MoM A4, dan checkpoint yang disimpan di{' '}
                <code>localStorage</code>. File audio tidak disimpan sebagai base64 agar bebas error.
              </p>
              <div className="grid grid-cols-2 gap-2 mb-2">
                <button
                  type="button"
                  onClick={exportBackupJSON}
                  className="py-2 px-3 rounded-lg bg-[#01875f] text-white text-xs font-bold flex items-center justify-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> Ekspor JSON
                </button>
                <input
                  ref={backupFileInputRef}
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={importBackupJSON}
                />
                <button
                  type="button"
                  onClick={() => backupFileInputRef.current?.click()}
                  className="py-2 px-3 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-1"
                >
                  <Upload className="w-3.5 h-3.5" /> Impor JSON
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  clearCheckpoint();
                  showToast('Checkpoint proses di Local Storage dihapus.', 'info');
                }}
                className="w-full py-2 px-3 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold"
              >
                🧹 Hapus Checkpoint Proses Tersimpan
              </button>
            </div>

            {/* Whisper On-Device Panel */}
            <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[15px] font-extrabold">🎙 Mesin Whisper On-Device</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                    whisperInstalled
                      ? 'bg-[#E6F4EF] text-[#016B4B]'
                      : 'bg-amber-50 text-amber-800'
                  }`}
                >
                  {whisperInstalled ? '● Terpasang' : 'Belum Terpasang'}
                </span>
              </div>
              <div className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl mb-3 leading-relaxed">
                {whisperInstalled ? (
                  <>
                    <strong>Status:</strong> Terpasang di Cache HP (~{whisperCacheMB} MB)
                    <br />
                    <strong>Konfigurasi:</strong> ONNX WASM 1-Thread (q8), segmen 28 detik.
                  </>
                ) : (
                  <>
                    <strong>Status:</strong> Belum ada model Whisper di cache HP. Ketuk tombol di
                    bawah untuk mengunduh <strong>{settings.whisperModel}</strong> ({modelSizeLbl}).
                  </>
                )}
              </div>

              <div className="mb-3">
                <label className="block text-xs font-bold mb-1">Model Whisper (Multilingual)</label>
                <select
                  value={settings.whisperModel}
                  onChange={(e) => {
                    const next = { ...settings, whisperModel: e.target.value };
                    persistSettings(next);
                    checkWhisperCache(next.whisperModel);
                  }}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="Xenova/whisper-tiny">Xenova/whisper-tiny (~40 MB — Cepat &amp; Hemat RAM)</option>
                  <option value="Xenova/whisper-base">Xenova/whisper-base (~75 MB — Akurasi Lebih Tinggi)</option>
                </select>
              </div>

              <div className="mb-3">
                <label className="block text-xs font-bold mb-1">Bahasa Transkripsi</label>
                <select
                  value={settings.whisperLang}
                  onChange={(e) => persistSettings({ ...settings, whisperLang: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="indonesian">Indonesia (id)</option>
                  <option value="english">English (en)</option>
                  <option value="auto">Otomatis (Auto-Detect)</option>
                </select>
              </div>

              {whisperProgress && (
                <div className="mb-3">
                  <div className="flex justify-between text-xs font-bold text-[#01875f]">
                    <span className="truncate max-w-[75%]">{whisperProgress.file}</span>
                    <span>{whisperProgress.pct}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden my-1">
                    <div
                      className="h-full bg-[#01875f]"
                      style={{ width: `${whisperProgress.pct}%` }}
                    />
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={whisperInstalling}
                onClick={handleInstallWhisper}
                className="w-full py-2.5 px-4 rounded-xl bg-[#01875f] text-white text-sm font-bold mb-2 disabled:opacity-50"
              >
                {whisperInstalling
                  ? '⏳ Sedang Mengunduh Model...'
                  : whisperInstalled
                  ? `↻ Muat / Perbarui Model (${modelSizeLbl})`
                  : `⬇ Install Mesin Whisper Sekarang (${modelSizeLbl})`}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleTestWhisper}
                  className="py-2 px-3 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold"
                >
                  🧪 Uji Mesin Whisper
                </button>
                <button
                  type="button"
                  onClick={handleClearWhisperCache}
                  className="py-2 px-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-bold"
                >
                  🗑 Hapus Cache Model
                </button>
              </div>

              {whisperDiag && (
                <div
                  className={`mt-2.5 p-2.5 rounded-xl text-xs font-semibold ${
                    whisperDiag.ok
                      ? 'bg-[#E6F4EF] text-[#016B4B] border border-emerald-200'
                      : 'bg-red-50 text-red-800 border border-red-200'
                  }`}
                >
                  {whisperDiag.text}
                </div>
              )}
            </div>
          </main>
        )}

        {/* ==================== VIEW 4: SETELAN ==================== */}
        {activeView === 'settings' && (
          <main className="p-3.5 pb-28 flex-1 space-y-3">
            <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm">
              <div className="text-[15px] font-extrabold mb-3">Pengaturan Default Dokumen</div>
              <div className="mb-3">
                <label className="block text-xs font-bold mb-1">Nama Proyek / Perusahaan Default</label>
                <input
                  type="text"
                  value={settings.defaultProject}
                  onChange={(e) => persistSettings({ ...settings, defaultProject: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div className="text-xs text-[#016B4B] font-bold">
                💾 Semua setelan tersimpan otomatis ke Local Storage.
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm">
              <div className="text-[15px] font-extrabold mb-2">Arsitektur 100% Lokal Anti-Crash</div>
              <div className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl mb-3 leading-relaxed">
                • <strong>Zero Server Gemini</strong>: Tidak ada API Key &amp; tidak ada data keluar.
                <br />• <strong>Checkpoint Local Storage</strong>: Setiap segmen 28 detik langsung disimpan.
                <br />• <strong>Hemat RAM Android</strong>: ONNX WASM 1-Thread (q8), rekam 32 kbps, tanpa blur GPU.
              </div>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const sample = createSampleNote();
                    persistNotes([sample, ...notes.filter((x) => x.id !== sample.id)]);
                    showToast('Contoh rapat AZUR BALI dimuat ulang.', 'success');
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-slate-100 border border-slate-200 text-slate-800 text-xs font-bold"
                >
                  ↻ Muat / Reset Contoh Awal (AZUR BALI)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmModal({
                      title: 'Hapus Semua Catatan?',
                      msg: 'Semua catatan di Local Storage akan dihapus permanen (cache model Whisper tetap aman).',
                      onConfirm: () => {
                        setConfirmModal(null);
                        persistNotes([]);
                        clearCheckpoint();
                        showToast('Semua catatan di Local Storage dibersihkan.', 'info');
                      }
                    })
                  }
                  className="w-full py-2.5 px-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold"
                >
                  🗑 Bersihkan Semua Catatan di Local Storage
                </button>
              </div>
            </div>
          </main>
        )}

        {/* ==================== VIEW 5: DETAIL CATATAN (4 TAB) ==================== */}
        {activeView === 'detail' && currentNote && (
          <main className="p-3.5 pb-28 flex-1">
            <div className="flex items-center gap-2 mb-1.5">
              <button
                type="button"
                onClick={() => setActiveView('home')}
                className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <input
                type="text"
                value={currentNote.title}
                onChange={(e) => updateCurrentNote((n) => ({ ...n, title: e.target.value }))}
                className="flex-1 text-base font-extrabold bg-transparent px-1.5 py-1 rounded-lg outline-none focus:bg-white focus:border focus:border-[#01875f]"
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 px-1 mb-2.5">
              <span>
                {currentNote.category} • {fmtDateShort(currentNote.createdAt)}
              </span>
              <span className="text-[#016B4B] font-bold">{autoSaveText}</span>
            </div>

            {/* 4 Segmented Tabs */}
            <div className="grid grid-cols-4 gap-1 bg-slate-200 p-1 rounded-xl mb-3">
              {[
                { id: 'summary', label: 'Ringkasan' },
                { id: 'transcript', label: 'Transkrip' },
                { id: 'mom', label: 'Format MoM' },
                { id: 'ask', label: 'Tanya Lokal' }
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDetailTab(t.id)}
                  className={`py-2 px-1 rounded-lg text-[11.5px] font-bold ${
                    detailTab === t.id ? 'bg-white text-[#01875f] shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Tab: Format MoM */}
            {detailTab === 'mom' && (
              <div>
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  <button
                    type="button"
                    onClick={() => setMomZoom100((z) => !z)}
                    className="py-1.5 px-2.5 rounded-lg bg-white border border-slate-200 text-xs font-bold flex items-center gap-1"
                  >
                    <ZoomIn className="w-3.5 h-3.5" /> {momZoom100 ? 'Zoom 100%' : 'Fit A4'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMomEditForm(currentNote.momMeta || getSampleMeta());
                      setShowMoMEditModal(true);
                    }}
                    className="py-1.5 px-2.5 rounded-lg bg-white border border-slate-200 text-xs font-bold flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit Info &amp; Peserta
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const nlp = buildSmartLocalSummaryAndMoM(
                        currentNote.transcript,
                        currentNote.momMeta?.attendees
                      );
                      updateCurrentNote((n) => ({ ...n, summary: nlp.summary, momRows: nlp.momRows }));
                      showToast('Tabel MoM disinkronkan dari Ringkasan Lokal.', 'success');
                    }}
                    className="py-1.5 px-2.5 rounded-lg bg-white border border-slate-200 text-xs font-bold flex items-center gap-1"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Sinkron Lokal
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateCurrentNote((n) => ({
                        ...n,
                        momRows: [...(n.momRows || []), { no: '', matter: '', pic: '', due: '' }]
                      }))
                    }
                    className="py-1.5 px-2.5 rounded-lg bg-white border border-slate-200 text-xs font-bold"
                  >
                    + Baris
                  </button>
                </div>

                <MoMA4Document
                  meta={currentNote.momMeta || getSampleMeta()}
                  rows={currentNote.momRows || getSampleRows()}
                  editable={true}
                  zoom100={momZoom100}
                  onMetaChange={(nextMeta) => updateCurrentNote((n) => ({ ...n, momMeta: nextMeta }))}
                  onRowChange={(nextRows) => updateCurrentNote((n) => ({ ...n, momRows: nextRows }))}
                />

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="py-2 px-3 rounded-lg bg-[#01875f] text-white text-xs font-bold flex items-center justify-center gap-1"
                  >
                    <Printer className="w-3.5 h-3.5" /> Cetak / PDF A4
                  </button>
                  <button
                    type="button"
                    onClick={exportMoMWord}
                    className="py-2 px-3 rounded-lg bg-white border border-slate-200 text-slate-800 text-xs font-bold"
                  >
                    📄 Word (.doc)
                  </button>
                  <button
                    type="button"
                    onClick={exportMoMMarkdown}
                    className="py-2 px-3 rounded-lg bg-white border border-slate-200 text-slate-800 text-xs font-bold"
                  >
                    📝 Markdown (.md)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const p = document.getElementById('mom-a4-paper');
                      if (p) copyTextSafe(p.innerText, 'Teks MoM disalin ke clipboard.');
                    }}
                    className="py-2 px-3 rounded-lg bg-white border border-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" /> Salin Teks
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const p = document.getElementById('mom-a4-paper');
                      if (p) {
                        window.open(
                          'https://wa.me/?text=' + encodeURIComponent(p.innerText.slice(0, 1800)),
                          '_blank'
                        );
                      }
                    }}
                    className="col-span-2 py-2 px-3 rounded-lg bg-[#01875f] text-white text-xs font-bold flex items-center justify-center gap-1"
                  >
                    <Share2 className="w-3.5 h-3.5" /> Bagikan ke WhatsApp
                  </button>
                </div>
              </div>
            )}

            {/* Tab: Ringkasan */}
            {detailTab === 'summary' && (
              <div className="space-y-3">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      const nlp = buildSmartLocalSummaryAndMoM(
                        currentNote.transcript,
                        currentNote.momMeta?.attendees
                      );
                      updateCurrentNote((n) => ({ ...n, summary: nlp.summary }));
                      showToast('Ringkasan lokal diperbarui (< 50ms)!', 'success');
                    }}
                    className="py-1.5 px-3 rounded-lg bg-white border border-slate-200 text-xs font-bold"
                  >
                    ↻ Proses Ulang Ringkasan Lokal
                  </button>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-3.5">
                  <div className="text-xs font-extrabold text-[#016B4B] mb-1.5">✨ Ringkasan Eksekutif</div>
                  <p className="text-sm text-slate-700">{currentNote.summary?.executiveSummary || '-'}</p>
                </div>
                {currentNote.summary?.keyDecisions?.length > 0 && (
                  <div className="bg-white border border-slate-200 rounded-2xl p-3.5">
                    <div className="text-xs font-extrabold text-[#016B4B] mb-1.5">✅ Keputusan Rapat</div>
                    <ul className="list-disc pl-5 text-sm space-y-1">
                      {currentNote.summary.keyDecisions.map((d, i) => (
                        <li key={i}>{d}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="bg-white border border-slate-200 rounded-2xl p-3.5">
                  <div className="text-xs font-extrabold text-[#016B4B] mb-2">📋 Action Items</div>
                  {(currentNote.summary?.actionItems || []).map((a, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 mb-2">
                      <input
                        type="checkbox"
                        checked={!!a.done}
                        onChange={() =>
                          updateCurrentNote((n) => ({
                            ...n,
                            summary: {
                              ...n.summary,
                              actionItems: n.summary.actionItems.map((it, i) =>
                                i === idx ? { ...it, done: !it.done } : it
                              )
                            }
                          }))
                        }
                        className="mt-0.5 w-4 h-4 accent-[#01875f]"
                      />
                      <div className="flex-1 min-w-0">
                        <div className={`text-xs font-bold ${a.done ? 'line-through text-slate-400' : ''}`}>
                          {a.task}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          PIC: {a.pic || '-'} • Due: {a.deadline || '-'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tab: Transkrip */}
            {detailTab === 'transcript' && (
              <div>
                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    value={trSearchQuery}
                    onChange={(e) => setTrSearchQuery(e.target.value)}
                    placeholder="Cari kata di transkrip..."
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setEditTrText(currentNote.transcript || '');
                      setShowEditTrModal(true);
                    }}
                    className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold"
                  >
                    ✎ Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => copyTextSafe(currentNote.transcript || '', 'Transkrip disalin.')}
                    className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold"
                  >
                    Salin
                  </button>
                </div>
                {String(currentNote.transcript || '')
                  .split(/\n+/)
                  .filter((l) => l.trim() && (!trSearchQuery || l.toLowerCase().includes(trSearchQuery.toLowerCase())))
                  .map((line, i) => {
                    const m = line.match(/^\[(\d{1,2}:\d{2})\]\s*([^:]+):\s*(.*)$/);
                    return (
                      <div key={i} className="bg-white border border-slate-200 rounded-xl p-3 mb-2">
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-xs font-extrabold text-slate-900">
                            {m ? m[2].trim() : 'Pembicara 1'}
                          </span>
                          <span className="text-[11px] font-bold text-[#016B4B] bg-[#E6F4EF] px-2 py-0.5 rounded">
                            [{m ? m[1] : '00:00'}]
                          </span>
                        </div>
                        <div className="text-xs text-slate-700">{m ? m[3].trim() : line}</div>
                      </div>
                    );
                  })}
              </div>
            )}

            {/* Tab: Tanya Lokal */}
            {detailTab === 'ask' && (
              <div>
                <div className="flex gap-1.5 flex-wrap mb-3">
                  {[
                    'Sebutkan semua daftar tugas beserta PIC dan tenggat waktunya.',
                    'Apa saja keputusan penting dalam rapat ini?',
                    'Buat draft pesan follow-up singkat dari rapat ini.'
                  ].map((q, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleAskSend(q)}
                      className="px-3 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-700"
                    >
                      {i === 0 ? 'Daftar tugas & PIC' : i === 1 ? 'Keputusan rapat' : 'Draft follow-up'}
                    </button>
                  ))}
                </div>
                <div className="flex flex-col gap-2 mb-3">
                  {(!currentNote.chatHistory || currentNote.chatHistory.length === 0) && (
                    <div className="bg-white border border-slate-200 rounded-2xl p-3 text-xs text-slate-700">
                      Halo! Mesin <strong>Tanya Lokal</strong> siap mencari PIC, tenggat waktu, atau
                      keputusan dari rapat ini — 100% offline tanpa server.
                    </div>
                  )}
                  {(currentNote.chatHistory || []).map((m, i) => (
                    <div
                      key={i}
                      className={`p-3 rounded-2xl text-xs whitespace-pre-wrap max-w-[88%] ${
                        m.role === 'user'
                          ? 'self-end bg-[#01875f] text-white'
                          : 'self-start bg-white border border-slate-200 text-slate-800'
                      }`}
                    >
                      {m.text}
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={askInput}
                    onChange={(e) => setAskInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAskSend()}
                    placeholder="Tanyakan PIC, tenggat, atau topik rapat..."
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleAskSend()}
                    className="px-4 py-2 rounded-xl bg-[#01875f] text-white text-xs font-bold"
                  >
                    Cari
                  </button>
                </div>
              </div>
            )}
          </main>
        )}

        {/* ==================== 5-SLOT SYMMETRIC BOTTOM NAVIGATION ==================== */}
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] h-[68px] bg-white border-t border-slate-200 grid grid-cols-5 items-center z-40">
          {[
            { id: 'home', label: 'Catatan', Icon: FileText },
            { id: 'templates', label: 'Template', Icon: LayoutTemplate }
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveView(id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] ${
                activeView === id ? 'text-[#01875f] font-extrabold' : 'text-slate-500 font-semibold'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{label}</span>
            </button>
          ))}

          {/* Center FAB + */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => {
                if (activeProcess.running) {
                  showToast(`Sedang berjalan: ${activeProcess.title}`, 'warning');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                } else {
                  setShowNewSheet(true);
                }
              }}
              aria-label="Mulai Catatan Baru"
              className={`w-14 h-14 -mt-6 rounded-full text-white flex items-center justify-center border-4 border-white shadow-lg ${
                activeProcess.running ? 'bg-orange-600' : 'bg-[#01875f]'
              }`}
            >
              {activeProcess.running ? <div className="css-spinner" /> : <Plus className="w-7 h-7" />}
            </button>
          </div>

          {[
            { id: 'local', label: 'Lokal', Icon: Database },
            { id: 'settings', label: 'Setelan', Icon: Settings }
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveView(id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] ${
                activeView === id ? 'text-[#01875f] font-extrabold' : 'text-slate-500 font-semibold'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Hidden Audio File Input */}
      <input
        ref={audioFileInputRef}
        type="file"
        accept="audio/*,.mp3,.m4a,.wav,.ogg,.webm,.aac"
        className="hidden"
        onChange={handleAudioImport}
      />

      {/* ==================== BOTTOM SHEET: MULAI CATATAN BARU ==================== */}
      {showNewSheet && (
        <div
          onClick={() => setShowNewSheet(false)}
          className="fixed inset-0 z-50 bg-slate-900/55 flex items-end justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[480px] bg-white rounded-t-3xl p-4 pb-7"
          >
            <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto mb-3.5" />
            <div className="flex items-center justify-between mb-3.5">
              <span className="text-base font-extrabold">Mulai Catatan Baru (100% Lokal)</span>
              <button
                type="button"
                onClick={() => setShowNewSheet(false)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={openRecordStudio}
              className="w-full flex items-center gap-3.5 p-3.5 rounded-2xl border border-slate-200 mb-2.5 text-left active:bg-[#E6F4EF]"
            >
              <div className="w-11 h-11 rounded-xl bg-[#E6F4EF] text-[#01875f] flex items-center justify-center shrink-0">
                <Mic className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-extrabold">Rekam Suara Langsung (+ Live Caption)</div>
                <div className="text-xs text-slate-500">
                  Rekam ringan 32 kbps + Live Caption otomatis, lalu transkrip via Whisper Lokal.
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowNewSheet(false);
                audioFileInputRef.current?.click();
              }}
              className="w-full flex items-center gap-3.5 p-3.5 rounded-2xl border border-slate-200 mb-2.5 text-left active:bg-blue-50"
            >
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-extrabold">Impor File Audio (Whisper Lokal)</div>
                <div className="text-xs text-slate-500">
                  MP3, M4A, WAV, OGG, WEBM, AAC. Diproses 28 detik/segmen + checkpoint lokal.
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowNewSheet(false);
                setShowManualModal(true);
              }}
              className="w-full flex items-center gap-3.5 p-3.5 rounded-2xl border border-slate-200 text-left active:bg-amber-50"
            >
              <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Edit3 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-extrabold">Tempel Transkrip / Catatan Manual</div>
                <div className="text-xs text-slate-500">
                  Langsung buat Ringkasan &amp; Format MoM A4 secara instan (&lt; 50ms).
                </div>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* ==================== MODAL: STUDIO REKAM ==================== */}
      {showRecordModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="w-full max-w-[420px] bg-white rounded-2xl p-4 shadow-xl">
            <div className="flex items-center justify-between mb-2">
              <span className="text-base font-extrabold">🎙 Studio Rekam (32 kbps)</span>
              <button type="button" onClick={cancelRecording} className="p-1.5 rounded-full bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-4xl font-extrabold text-center tabular-nums my-2">
              {fmtTime(recSeconds)}
            </div>
            <canvas
              ref={waveCanvasRef}
              className="w-full h-[58px] bg-slate-100 border border-slate-200 rounded-xl mb-3 block"
            />
            <div className="text-[11.5px] font-bold text-slate-500 mb-1">
              Live Caption (Disimpan ke Local Storage):
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 min-h-[70px] max-h-[110px] overflow-y-auto text-xs mb-3">
              {recLiveText}
            </div>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <button
                type="button"
                onClick={togglePauseRecording}
                className="py-2 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold flex items-center justify-center gap-1"
              >
                {recPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                {recPaused ? 'Lanjut' : 'Jeda'}
              </button>
              <button
                type="button"
                onClick={cancelRecording}
                className="py-2 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold"
              >
                ✕ Batal
              </button>
            </div>
            <button
              type="button"
              onClick={() => stopAndProcessRecording(false)}
              className="w-full py-2.5 rounded-xl bg-[#01875f] text-white text-xs font-bold mb-2 flex items-center justify-center gap-1"
            >
              <Square className="w-3.5 h-3.5" /> Selesai &amp; Transkrip Whisper Lokal
            </button>
            <button
              type="button"
              onClick={() => stopAndProcessRecording(true)}
              className="w-full py-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold"
            >
              ⚡ Pakai Teks Live Caption Langsung
            </button>
          </div>
        </div>
      )}

      {/* ==================== MODAL: MANUAL TRANSCRIPT ==================== */}
      {showManualModal && (
        <div
          onClick={() => setShowManualModal(false)}
          className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] bg-white rounded-2xl p-4 shadow-xl"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-base font-extrabold">Tempel Transkrip / Catatan Manual</span>
              <button type="button" onClick={() => setShowManualModal(false)} className="p-1.5 rounded-full bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="mb-2.5">
              <label className="block text-xs font-bold mb-1">Judul Rapat</label>
              <input
                type="text"
                value={manualForm.title}
                onChange={(e) => setManualForm({ ...manualForm, title: e.target.value })}
                placeholder="Mis: Weekly Coordination Meeting"
                className="w-full p-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="mb-2.5">
              <label className="block text-xs font-bold mb-1">Kategori</label>
              <select
                value={manualForm.category}
                onChange={(e) => setManualForm({ ...manualForm, category: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="Rapat">Rapat</option>
                <option value="Proyek">Proyek</option>
                <option value="Memo Suara">Memo Suara</option>
                <option value="Kuliah">Kuliah</option>
              </select>
            </div>
            <div className="mb-3">
              <label className="block text-xs font-bold mb-1">Isi Transkrip / Catatan</label>
              <textarea
                value={manualForm.text}
                onChange={(e) => setManualForm({ ...manualForm, text: e.target.value })}
                placeholder="Tempel teks hasil rapat di sini..."
                className="w-full p-2.5 rounded-xl border border-slate-200 text-sm min-h-[120px]"
              />
            </div>
            <button
              type="button"
              onClick={submitManualNote}
              className="w-full py-2.5 rounded-xl bg-[#01875f] text-white text-sm font-bold"
            >
              ✨ Buat Ringkasan &amp; MoM A4 Lokal
            </button>
          </div>
        </div>
      )}

      {/* ==================== MODAL: EDIT TRANSKRIP ==================== */}
      {showEditTrModal && (
        <div
          onClick={() => setShowEditTrModal(false)}
          className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] bg-white rounded-2xl p-4 shadow-xl"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-base font-extrabold">✎ Edit Transkrip Manual</span>
              <button type="button" onClick={() => setShowEditTrModal(false)} className="p-1.5 rounded-full bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              value={editTrText}
              onChange={(e) => setEditTrText(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 text-sm min-h-[180px] mb-3"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowEditTrModal(false)}
                className="px-3 py-2 rounded-lg bg-slate-100 text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  updateCurrentNote((n) => ({ ...n, transcript: editTrText.trim() }));
                  setShowEditTrModal(false);
                  showToast('Transkrip diperbarui di Local Storage.', 'success');
                }}
                className="px-3 py-2 rounded-lg bg-[#01875f] text-white text-xs font-bold"
              >
                Simpan ke Local Storage
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: EDIT INFO & PESERTA MOM ==================== */}
      {showMoMEditModal && (
        <div
          onClick={() => setShowMoMEditModal(false)}
          className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] max-h-[88vh] overflow-y-auto bg-white rounded-2xl p-4 shadow-xl"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-base font-extrabold">✎ Edit Info &amp; Peserta MoM</span>
              <button type="button" onClick={() => setShowMoMEditModal(false)} className="p-1.5 rounded-full bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            {[
              { key: 'project', label: 'Judul Proyek (Baris 1)' },
              { key: 'subtitle', label: 'Subjudul Rapat (Baris 2)' },
              { key: 'date', label: 'Date' },
              { key: 'time', label: 'Time' },
              { key: 'location', label: 'Location' }
            ].map((f) => (
              <div key={f.key} className="mb-2.5">
                <label className="block text-xs font-bold mb-1">{f.label}</label>
                <input
                  type="text"
                  value={momEditForm[f.key] || ''}
                  onChange={(e) => setMomEditForm({ ...momEditForm, [f.key]: e.target.value })}
                  className="w-full p-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            ))}
            <div className="mb-3">
              <label className="block text-xs font-bold mb-1">
                Attendees In person (1 baris per peserta: Nama - INSTANSI)
              </label>
              <textarea
                value={momEditForm.attendees || ''}
                onChange={(e) => setMomEditForm({ ...momEditForm, attendees: e.target.value })}
                className="w-full p-2 rounded-xl border border-slate-200 text-sm min-h-[110px]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowMoMEditModal(false)}
                className="px-3 py-2 rounded-lg bg-slate-100 text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  updateCurrentNote((n) => ({ ...n, momMeta: momEditForm }));
                  setShowMoMEditModal(false);
                  showToast('Info & peserta MoM disimpan ke Local Storage.', 'success');
                }}
                className="px-3 py-2 rounded-lg bg-[#01875f] text-white text-xs font-bold"
              >
                Terapkan ke A4
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: KONFIRMASI KUSTOM ==================== */}
      {confirmModal && (
        <div
          onClick={() => setConfirmModal(null)}
          className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[350px] bg-white rounded-2xl p-4 shadow-xl"
          >
            <div className="text-base font-extrabold mb-2">{confirmModal.title}</div>
            <p className="text-xs text-slate-600 mb-4">{confirmModal.msg}</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="px-3 py-2 rounded-lg bg-slate-100 text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmModal.onConfirm}
                className="px-3 py-2 rounded-lg bg-red-600 text-white text-xs font-bold"
              >
                Ya, Lanjutkan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TOAST CONTAINER ==================== */}
      <div className="fixed top-[70px] left-1/2 -translate-x-1/2 w-[calc(100%-28px)] max-w-[452px] z-50 flex flex-col gap-1.5 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-3.5 py-2.5 rounded-xl text-white text-xs font-semibold flex items-center justify-between gap-2 pointer-events-auto shadow-md ${
              t.type === 'success'
                ? 'bg-[#016B4B]'
                : t.type === 'warning'
                ? 'bg-amber-800'
                : t.type === 'error'
                ? 'bg-red-800'
                : 'bg-slate-800'
            }`}
          >
            <span>{t.msg}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              className="font-bold opacity-80"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
```
