import React from 'react';
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
} from '@react-pdf/renderer';
import type { Evaluation, Exercice } from '@/lib/types';

// ── Palette ────────────────────────────────────────────────────────────────
const C = {
  teal: '#3b7a8c',
  tealLight: '#e6f0f3',
  tealMid: '#c0dae3',
  ink: '#1a1a1a',
  inkSoft: '#5a5a5a',
  line: '#d4d4d4',
  answer: '#1a6b40',
  white: '#ffffff',
  pageBg: '#ffffff',
};

// ── Styles ──────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  page: {
    backgroundColor: C.pageBg,
    paddingTop: 28,
    paddingBottom: 36,
    paddingHorizontal: 36,
    fontFamily: 'Helvetica',
    fontSize: 10,
    color: C.ink,
  },
  // Page top label
  pageLabel: {
    fontSize: 7,
    color: C.teal,
    fontFamily: 'Helvetica-Bold',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 3,
  },
  // Main title
  docTitle: {
    fontSize: 22,
    fontFamily: 'Helvetica-Bold',
    color: C.ink,
    marginBottom: 2,
  },
  docSubtitle: {
    fontSize: 9,
    color: C.inkSoft,
    marginBottom: 10,
  },
  // Student info row
  infoRow: {
    flexDirection: 'row',
    borderTop: `1 solid ${C.line}`,
    borderBottom: `1 solid ${C.line}`,
    paddingVertical: 6,
    gap: 20,
    marginBottom: 10,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  infoLabel: {
    fontSize: 9,
    color: C.inkSoft,
  },
  infoBlank: {
    borderBottom: `1 solid ${C.ink}`,
    width: 100,
    height: 12,
  },
  infoBlankNarrow: {
    borderBottom: `1 solid ${C.ink}`,
    width: 60,
    height: 12,
  },
  // Consignes
  consignes: {
    backgroundColor: C.tealLight,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 6,
    fontSize: 9,
    color: C.inkSoft,
  },
  duree: {
    fontSize: 8.5,
    color: C.inkSoft,
    marginBottom: 14,
  },
  // Exercise block
  exBlock: {
    marginBottom: 14,
    breakInside: 'avoid',
  },
  // Exercise header band
  exHeader: {
    backgroundColor: C.tealLight,
    borderLeft: `3 solid ${C.teal}`,
    paddingHorizontal: 8,
    paddingVertical: 5,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  exHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  exNum: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    color: C.teal,
  },
  exType: {
    fontSize: 8,
    color: C.teal,
    fontStyle: 'italic',
  },
  exPts: {
    fontSize: 9,
    color: C.teal,
    fontFamily: 'Helvetica-Bold',
  },
  // Consigne
  exConsigne: {
    fontSize: 9.5,
    fontFamily: 'Helvetica-Bold',
    color: C.ink,
    marginBottom: 5,
  },
  exEnonce: {
    fontSize: 9,
    color: C.inkSoft,
    marginBottom: 4,
  },
  // Answer blank inline
  inlineBlank: {
    borderBottom: `1 solid ${C.line}`,
    flex: 1,
    height: 13,
    marginLeft: 4,
  },
  inlineBlankAnswered: {
    borderBottom: `1.5 solid ${C.answer}`,
    flex: 1,
    height: 13,
    marginLeft: 4,
  },
  answerText: {
    fontSize: 9,
    color: C.answer,
    fontFamily: 'Helvetica-Bold',
  },
  // Ruled lines for open questions
  ruledLine: {
    borderBottom: `1 solid ${C.line}`,
    marginBottom: 8,
    height: 16,
  },
  // Checkbox
  checkbox: {
    width: 9,
    height: 9,
    border: `1 solid ${C.line}`,
    marginRight: 4,
    borderRadius: 1,
  },
  checkboxChecked: {
    width: 9,
    height: 9,
    backgroundColor: C.teal,
    borderRadius: 1,
    marginRight: 4,
  },
  // Table
  table: {
    marginTop: 4,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottom: `1 solid ${C.line}`,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: C.tealLight,
    borderBottom: `1 solid ${C.tealMid}`,
  },
  tableCell: {
    flex: 1,
    paddingHorizontal: 6,
    paddingVertical: 4,
    fontSize: 9,
    color: C.ink,
    borderRight: `1 solid ${C.line}`,
  },
  tableCellHeader: {
    flex: 1,
    paddingHorizontal: 6,
    paddingVertical: 4,
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: C.teal,
    borderRight: `1 solid ${C.tealMid}`,
  },
  // Corrigé header
  corrigeHeaderBand: {
    backgroundColor: C.teal,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 10,
    borderRadius: 2,
  },
  corrigeHeaderText: {
    fontSize: 8,
    color: C.white,
    fontFamily: 'Helvetica-Bold',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  // Footer
  footer: {
    position: 'absolute',
    bottom: 16,
    left: 36,
    right: 36,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTop: `1 solid ${C.line}`,
    paddingTop: 4,
  },
  footerText: {
    fontSize: 7,
    color: C.inkSoft,
  },
});

// ── Helpers ─────────────────────────────────────────────────────────────────

function toArr(v: string | string[] | undefined | null): string[] {
  if (!v) return [];
  return Array.isArray(v) ? v : [v];
}

function toStr(v: string | string[] | undefined | null): string {
  const a = toArr(v);
  return a[0] ?? '';
}

const TYPE_LABELS: Record<string, string> = {
  qcm: 'Choix multiple',
  texte_a_trous: 'Texte à trous',
  question_ouverte: 'Question ouverte',
  calcul: 'Calcul',
  vrai_faux: 'Vrai ou Faux',
  association: 'Association',
  legende: 'Légende',
  conjugaison: 'Conjugaison',
  tableau: 'Tableau',
  geometrie: 'Géométrie',
};

// ── Exercise renderers ───────────────────────────────────────────────────────

function ExerciceHeader({ ex }: { ex: Exercice }) {
  return (
    <View style={s.exHeader}>
      <View style={s.exHeaderLeft}>
        <Text style={s.exNum}>Exercice {ex.numero}</Text>
        <Text style={s.exType}>{TYPE_LABELS[ex.type] ?? ex.type}</Text>
      </View>
      {ex.points != null && (
        <Text style={s.exPts}>/ {ex.points} pt{ex.points > 1 ? 's' : ''}</Text>
      )}
    </View>
  );
}

function QCMBlock({ ex, showAnswer }: { ex: Exercice; showAnswer: boolean }) {
  const options = ex.options ?? [];
  const enonce = ex.enonce ?? '';
  const lines = enonce.split('\n').map(l => l.trim()).filter(Boolean);
  const correct = toArr(ex.reponse_correcte);

  if (lines.length > 1 && options.length > 0) {
    return (
      <View>
        {lines.map((line, i) => {
          const correctForLine = correct[i] ?? '';
          return (
            <View key={i} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginBottom: 5, gap: 6 }}>
              <Text style={{ fontSize: 9, fontFamily: 'Helvetica-Bold', minWidth: 90 }}>{line}</Text>
              <Text style={{ fontSize: 8, color: C.inkSoft }}>:</Text>
              {options.map(opt => {
                const checked = showAnswer && opt === correctForLine;
                return (
                  <View key={opt} style={{ flexDirection: 'row', alignItems: 'center', marginRight: 8 }}>
                    <View style={checked ? s.checkboxChecked : s.checkbox} />
                    <Text style={{ fontSize: 9, fontFamily: checked ? 'Helvetica-Bold' : 'Helvetica', color: checked ? C.answer : C.ink }}>{opt}</Text>
                  </View>
                );
              })}
            </View>
          );
        })}
      </View>
    );
  }

  const single = toStr(ex.reponse_correcte);
  return (
    <View>
      {options.map(opt => {
        const checked = showAnswer && opt === single;
        return (
          <View key={opt} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 5 }}>
            <View style={checked ? s.checkboxChecked : s.checkbox} />
            <Text style={{ fontSize: 9, fontFamily: checked ? 'Helvetica-Bold' : 'Helvetica', color: checked ? C.answer : C.ink }}>{opt}</Text>
          </View>
        );
      })}
    </View>
  );
}

function TrouBlock({ ex, showAnswer }: { ex: Exercice; showAnswer: boolean }) {
  const enonce = ex.enonce ?? '';
  const blancs = ex.blancs?.length ? ex.blancs : toArr(ex.reponse_correcte);
  if (!enonce.includes('___')) {
    return showAnswer
      ? <Text style={s.answerText}>{blancs.join(' / ')}</Text>
      : <View style={s.ruledLine} />;
  }
  const parts = enonce.split('___');
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end' }}>
      {parts.map((part, i) => (
        <React.Fragment key={i}>
          <Text style={{ fontSize: 9 }}>{part}</Text>
          {i < parts.length - 1 && (
            showAnswer
              ? <Text style={{ ...s.answerText, minWidth: 50, textAlign: 'center', borderBottom: `1.5 solid ${C.answer}` }}>{blancs[i] ?? '…'}</Text>
              : <View style={{ width: 60, borderBottom: `1 solid ${C.line}`, height: 12 }} />
          )}
        </React.Fragment>
      ))}
    </View>
  );
}

function OpenBlock({ ex, showAnswer }: { ex: Exercice; showAnswer: boolean }) {
  const answer = toArr(ex.reponse_correcte).join(' / ') || '-';
  if (showAnswer) {
    return (
      <View style={{ marginTop: 2 }}>
        <Text style={s.answerText}>{answer}</Text>
        {ex.explication_corrige && (
          <Text style={{ fontSize: 8, color: C.inkSoft, marginTop: 2, fontStyle: 'italic' }}>{ex.explication_corrige}</Text>
        )}
      </View>
    );
  }
  return (
    <View style={{ marginTop: 4 }}>
      {[0, 1, 2].map(i => <View key={i} style={s.ruledLine} />)}
    </View>
  );
}

function VraiFauxBlock({ ex, showAnswer }: { ex: Exercice; showAnswer: boolean }) {
  const stmts = (ex.enonce ?? '').split('\n').map(l => l.trim()).filter(Boolean);
  const correct = toArr(ex.reponse_correcte);

  if (stmts.length > 1) {
    return (
      <View>
        {stmts.map((stmt, i) => {
          const ans = (correct[i] ?? '').toLowerCase();
          const isVrai = ans.includes('vrai') || ans === 'v' || ans === 'true';
          const isFaux = ans.includes('faux') || ans === 'f' || ans === 'false';
          return (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 5, gap: 6 }}>
              <Text style={{ fontSize: 8.5, color: C.inkSoft, width: 10 }}>{i + 1}.</Text>
              <Text style={{ fontSize: 9, flex: 1 }}>{stmt}</Text>
              {(['Vrai', 'Faux'] as const).map(v => {
                const checked = showAnswer && ((v === 'Vrai' && isVrai) || (v === 'Faux' && isFaux));
                return (
                  <View key={v} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                    <View style={checked ? s.checkboxChecked : s.checkbox} />
                    <Text style={{ fontSize: 9, fontFamily: checked ? 'Helvetica-Bold' : 'Helvetica', color: checked ? C.answer : C.ink }}>{v}</Text>
                  </View>
                );
              })}
            </View>
          );
        })}
      </View>
    );
  }

  const ans = toStr(ex.reponse_correcte).toLowerCase();
  const isVrai = ans.includes('vrai') || ans === 'v';
  const isFaux = ans.includes('faux') || ans === 'f';
  return (
    <View style={{ flexDirection: 'row', gap: 16, marginTop: 4 }}>
      {(['Vrai', 'Faux'] as const).map(v => {
        const checked = showAnswer && ((v === 'Vrai' && isVrai) || (v === 'Faux' && isFaux));
        return (
          <View key={v} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <View style={checked ? s.checkboxChecked : s.checkbox} />
            <Text style={{ fontSize: 9, fontFamily: checked ? 'Helvetica-Bold' : 'Helvetica', color: checked ? C.answer : C.ink }}>{v}</Text>
          </View>
        );
      })}
    </View>
  );
}

function AssociationBlock({ ex, showAnswer }: { ex: Exercice; showAnswer: boolean }) {
  const left = (ex.enonce ?? '').split('\n').map(l => l.trim()).filter(Boolean);
  const right = ex.options ?? [];
  const correct = toArr(ex.reponse_correcte);

  if (left.length > 1 && right.length > 0) {
    return (
      <View style={{ flexDirection: 'row', marginTop: 4 }}>
        <View style={{ flex: 1, borderRight: `1 solid ${C.line}`, paddingRight: 8 }}>
          {left.map((item, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6, borderBottom: `1 solid ${C.line}`, paddingBottom: 4 }}>
              <Text style={{ fontSize: 9, fontFamily: 'Helvetica-Bold', width: 14, color: C.teal }}>{i + 1}.</Text>
              <Text style={{ fontSize: 9, flex: 1 }}>{item}</Text>
              {showAnswer
                ? <Text style={{ fontSize: 8.5, color: C.answer, fontFamily: 'Helvetica-Bold', marginLeft: 4 }}>{correct[i] ?? '-'}</Text>
                : <View style={{ width: 20, borderBottom: `1 dashed ${C.line}`, height: 10 }} />
              }
            </View>
          ))}
        </View>
        <View style={{ flex: 1, paddingLeft: 10 }}>
          {right.map((item, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6, borderBottom: `1 solid ${C.line}`, paddingBottom: 4 }}>
              <Text style={{ fontSize: 9, fontFamily: 'Helvetica-Bold', width: 16, color: C.inkSoft }}>{String.fromCharCode(65 + i)}.</Text>
              <Text style={{ fontSize: 9 }}>{item}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  }
  return <View style={{ marginTop: 4 }}>{[0, 1, 2, 3].map(i => <View key={i} style={s.ruledLine} />)}</View>;
}

function ConjugaisonBlock({ ex, showAnswer }: { ex: Exercice; showAnswer: boolean }) {
  const PRONOUNS = ["Je / J'", 'Tu', 'Il / Elle', 'Nous', 'Vous', 'Ils / Elles'];
  const answers = toArr(ex.reponse_correcte);
  return (
    <View style={s.table}>
      {PRONOUNS.map((p, i) => (
        <View key={p} style={{ flexDirection: 'row', borderBottom: `1 solid ${C.line}`, paddingVertical: 4 }}>
          <Text style={{ fontSize: 9, width: 70, color: C.inkSoft, fontFamily: 'Helvetica-Bold' }}>{p}</Text>
          {showAnswer
            ? <Text style={{ fontSize: 9, fontFamily: 'Helvetica-Bold', color: C.answer }}>{answers[i] ?? '-'}</Text>
            : <View style={{ flex: 1, borderBottom: `1 solid ${C.line}`, height: 10 }} />
          }
        </View>
      ))}
    </View>
  );
}

function LegendeBlock({ ex, showAnswer }: { ex: Exercice; showAnswer: boolean }) {
  const answers = toArr(ex.reponse_correcte);
  const count = answers.length || 4;
  return (
    <View style={{ marginTop: 4 }}>
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
          <View style={{ width: 16, height: 16, borderRadius: 8, border: `1 solid ${C.line}`, alignItems: 'center', justifyContent: 'center', marginRight: 6 }}>
            <Text style={{ fontSize: 7, fontFamily: 'Helvetica-Bold', color: C.ink }}>{i + 1}</Text>
          </View>
          {showAnswer
            ? <Text style={{ fontSize: 9, fontFamily: 'Helvetica-Bold', color: C.answer, borderBottom: `1.5 solid ${C.answer}`, flex: 1 }}>{answers[i] ?? '-'}</Text>
            : <View style={{ flex: 1, borderBottom: `1 solid ${C.line}`, height: 12 }} />
          }
        </View>
      ))}
    </View>
  );
}

function CalcBlock({ ex, showAnswer }: { ex: Exercice; showAnswer: boolean }) {
  const lines = (ex.enonce ?? '').split('\n').map(l => l.trim()).filter(Boolean);
  const answers = toArr(ex.reponse_correcte);

  // Multi-line: render each line with its blank (filled in corrigé mode)
  if (lines.length > 1) {
    return (
      <View style={{ marginTop: 4 }}>
        {lines.map((line, i) => {
          const ans = answers[i] ?? '-';
          const [before, after] = line.includes('___') ? line.split('___') : [line, ''];
          return (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-end', marginBottom: 7 }}>
              <Text style={{ fontSize: 9 }}>{before?.trimEnd()} </Text>
              {showAnswer
                ? <Text style={{ fontSize: 9, fontFamily: 'Helvetica-Bold', color: C.answer, minWidth: 60, textAlign: 'center', borderBottom: `1.5 solid ${C.answer}` }}>{ans}</Text>
                : <View style={{ width: 80, borderBottom: `1 solid ${C.line}`, height: 12 }} />
              }
              {after ? <Text style={{ fontSize: 9 }}> {after.trimStart()}</Text> : null}
            </View>
          );
        })}
      </View>
    );
  }

  if (showAnswer) {
    return <Text style={{ ...s.answerText, marginTop: 4 }}>= {answers.join(', ') || '-'}</Text>;
  }

  return <View style={{ marginTop: 6, height: 40, border: `1 dashed ${C.line}`, borderRadius: 2 }} />;
}

function TableauBlock({ ex, showAnswer }: { ex: Exercice; showAnswer: boolean }) {
  const cols = ex.colonnes ?? [];
  const rows = ex.options ?? [];
  const rowCount = rows.length || 4;
  if (cols.length === 0) return <View style={{ marginTop: 4 }}>{[0, 1, 2, 3].map(i => <View key={i} style={s.ruledLine} />)}</View>;

  return (
    <View style={{ marginTop: 6, border: `1 solid ${C.line}` }}>
      <View style={s.tableHeader}>
        {rows.length > 0 && <View style={{ ...s.tableCellHeader, flex: 1.2 }}><Text> </Text></View>}
        {cols.map((c, i) => <View key={i} style={s.tableCellHeader}><Text>{c}</Text></View>)}
      </View>
      {Array.from({ length: rowCount }).map((_, i) => (
        <View key={i} style={s.tableRow}>
          {rows.length > 0 && (
            <View style={{ ...s.tableCell, flex: 1.2, backgroundColor: C.tealLight }}>
              <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 8.5 }}>{rows[i] ?? ''}</Text>
            </View>
          )}
          {cols.map((_, j) => (
            <View key={j} style={s.tableCell}>
              <Text> </Text>
            </View>
          ))}
        </View>
      ))}
      {showAnswer && ex.explication_corrige && (
        <View style={{ padding: 6, backgroundColor: C.tealLight }}>
          <Text style={{ fontSize: 8, color: C.answer }}>{ex.explication_corrige}</Text>
        </View>
      )}
    </View>
  );
}

function GeometrieBlock({ ex, showAnswer }: { ex: Exercice; showAnswer: boolean }) {
  const figs = ex.figures ?? [];
  const correct = toArr(ex.reponse_correcte);
  if (figs.length === 0) return <View style={{ marginTop: 4 }}>{[0, 1, 2].map(i => <View key={i} style={s.ruledLine} />)}</View>;

  return (
    <View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
        {figs.map(fig => {
          const isCorrect = correct.includes(fig.label);
          return (
            <View key={fig.label} style={{
              width: 80,
              border: `1 solid ${showAnswer && isCorrect ? C.teal : C.line}`,
              borderRadius: 3,
              padding: 6,
              alignItems: 'center',
              backgroundColor: showAnswer && isCorrect ? C.tealLight : C.white,
            }}>
              <View style={{ width: 48, height: 36, backgroundColor: C.tealLight, borderRadius: 2, marginBottom: 4 }}>
                <Text style={{ fontSize: 7, color: C.teal, textAlign: 'center', marginTop: 12 }}>Fig.</Text>
              </View>
              <Text style={{ fontSize: 8, fontFamily: 'Helvetica-Bold', textAlign: 'center' }}>{fig.label}</Text>
              {showAnswer && (
                <Text style={{ fontSize: 7, color: isCorrect ? C.answer : C.inkSoft, marginTop: 2, fontFamily: 'Helvetica-Bold' }}>
                  {isCorrect ? 'CORRECT' : '-'}
                </Text>
              )}
            </View>
          );
        })}
      </View>
      <Text style={{ fontSize: 7.5, color: C.inkSoft, marginTop: 6, fontStyle: 'italic' }}>
        Les figures géométriques sont visibles dans l'application EvalVite.
      </Text>
    </View>
  );
}

// ── Main exercise block ──────────────────────────────────────────────────────

function ExerciceBlock({ ex, showAnswer }: { ex: Exercice; showAnswer: boolean }) {
  const enonce = ex.enonce ?? '';
  const eenoceLines = enonce.split('\n').map(l => l.trim()).filter(Boolean);
  const isMultiItemInBody = ['qcm', 'association', 'vrai_faux'].includes(ex.type) && eenoceLines.length > 1;
  const isCalcMultiline = ex.type === 'calcul' && eenoceLines.length > 1;

  return (
    <View style={s.exBlock}>
      <ExerciceHeader ex={ex} />
      <Text style={s.exConsigne}>{ex.consigne}</Text>

      {ex.type !== 'texte_a_trous' && !isMultiItemInBody && !isCalcMultiline && eenoceLines.length > 0 && enonce !== ex.consigne && (
        <View style={{ marginBottom: 4 }}>
          {eenoceLines.map((l, i) => <Text key={i} style={s.exEnonce}>{l}</Text>)}
        </View>
      )}

      {ex.type === 'qcm' && <QCMBlock ex={ex} showAnswer={showAnswer} />}
      {ex.type === 'texte_a_trous' && <TrouBlock ex={ex} showAnswer={showAnswer} />}
      {ex.type === 'question_ouverte' && <OpenBlock ex={ex} showAnswer={showAnswer} />}
      {ex.type === 'vrai_faux' && <VraiFauxBlock ex={ex} showAnswer={showAnswer} />}
      {ex.type === 'association' && <AssociationBlock ex={ex} showAnswer={showAnswer} />}
      {ex.type === 'conjugaison' && <ConjugaisonBlock ex={ex} showAnswer={showAnswer} />}
      {ex.type === 'legende' && <LegendeBlock ex={ex} showAnswer={showAnswer} />}
      {ex.type === 'calcul' && <CalcBlock ex={ex} showAnswer={showAnswer} />}
      {ex.type === 'tableau' && <TableauBlock ex={ex} showAnswer={showAnswer} />}
      {ex.type === 'geometrie' && <GeometrieBlock ex={ex} showAnswer={showAnswer} />}

      {showAnswer && ex.explication_corrige && !['vrai_faux', 'tableau', 'calcul', 'question_ouverte'].includes(ex.type) && (
        <Text style={{ fontSize: 8, color: C.inkSoft, fontStyle: 'italic', marginTop: 4 }}>
          {ex.explication_corrige}
        </Text>
      )}
    </View>
  );
}

// ── Section pages ────────────────────────────────────────────────────────────

function StudentPages({ evaluation }: { evaluation: Evaluation }) {
  return (
    <Page size="A4" style={s.page}>
      {/* Header */}
      <Text style={s.pageLabel}>{evaluation.matiere} · Évaluation d'entraînement</Text>
      <Text style={s.docTitle}>{evaluation.titre}</Text>
      {evaluation.consignes_generales && (
        <Text style={s.docSubtitle}>{evaluation.consignes_generales}</Text>
      )}

      {/* Student info */}
      <View style={s.infoRow}>
        <View style={s.infoItem}>
          <Text style={s.infoLabel}>Prénom :</Text>
          <View style={s.infoBlank} />
        </View>
        <View style={s.infoItem}>
          <Text style={s.infoLabel}>Date :</Text>
          <View style={s.infoBlankNarrow} />
        </View>
        {evaluation.total_points != null && (
          <View style={s.infoItem}>
            <Text style={s.infoLabel}>Total :</Text>
            <Text style={{ fontSize: 10, fontFamily: 'Helvetica-Bold' }}>...... / {evaluation.total_points}</Text>
          </View>
        )}
      </View>

      {evaluation.duree_estimee && (
        <Text style={s.duree}>Durée estimée : {evaluation.duree_estimee}</Text>
      )}

      {/* Exercises */}
      {evaluation.exercices.map(ex => (
        <ExerciceBlock key={ex.numero} ex={ex} showAnswer={false} />
      ))}

      {/* Footer */}
      <View style={s.footer} fixed>
        <Text style={s.footerText}>{evaluation.titre}</Text>
        <Text style={s.footerText} render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
      </View>
    </Page>
  );
}

function CorrigePages({ evaluation }: { evaluation: Evaluation }) {
  return (
    <Page size="A4" style={s.page}>
      {/* Corrigé header */}
      <View style={s.corrigeHeaderBand}>
        <Text style={s.corrigeHeaderText}>Corrigé · À garder pour le parent</Text>
      </View>

      <Text style={s.pageLabel}>{evaluation.matiere}</Text>
      <Text style={s.docTitle}>{evaluation.titre}</Text>
      <Text style={{ ...s.docSubtitle, marginBottom: 12 }}>Corrigé complet</Text>

      {/* Exercises */}
      {evaluation.exercices.map(ex => (
        <ExerciceBlock key={ex.numero} ex={ex} showAnswer={true} />
      ))}

      {/* Footer */}
      <View style={s.footer} fixed>
        <Text style={s.footerText}>Corrigé · {evaluation.titre}</Text>
        <Text style={s.footerText} render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
      </View>
    </Page>
  );
}

// ── Root document ────────────────────────────────────────────────────────────

export function EvaluationPDF({ evaluation }: { evaluation: Evaluation }) {
  return (
    <Document title={evaluation.titre} author="EvalVite" language="fr">
      <StudentPages evaluation={evaluation} />
      <CorrigePages evaluation={evaluation} />
    </Document>
  );
}
