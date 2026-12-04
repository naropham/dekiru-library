"use client";

import React from "react";
import { Document, Page, Text, View, StyleSheet, Font } from "@react-pdf/renderer";
import { GeneratedEssayExam } from "@/lib/pdfExamBuilder";

// Register Noto Sans JP + Vietnamese-compatible fallback pinned to immutable release tag
Font.register({
  family: "NotoSansJP",
  src: "https://cdn.jsdelivr.net/gh/notofonts/noto-cjk@Sans2.004/Sans/OTF/Japanese/NotoSansCJKjp-Regular.otf",
});

const styles = StyleSheet.create({
  page: {
    padding: 36,
    fontFamily: "NotoSansJP",
    fontSize: 10,
    color: "#1E293B",
    lineHeight: 1.55,
  },
  headerBox: {
    borderWidth: 2,
    borderColor: "#0F172A",
    borderRadius: 6,
    padding: 12,
    marginBottom: 16,
  },
  title: {
    fontSize: 15,
    textAlign: "center",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 9.5,
    textAlign: "center",
    color: "#475569",
    marginBottom: 10,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#CBD5E1",
    paddingTop: 8,
    fontSize: 9,
  },
  studentRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
    fontSize: 9.5,
  },
  sectionHeader: {
    backgroundColor: "#F1F5F9",
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderLeftWidth: 4,
    borderLeftColor: "#FF5A4E",
    marginTop: 12,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 11,
  },
  sectionSub: {
    fontSize: 8.5,
    color: "#64748B",
  },
  questionBlock: {
    marginBottom: 12,
  },
  questionText: {
    fontSize: 9.8,
    marginBottom: 4,
  },
  hintText: {
    fontSize: 8.5,
    color: "#0369A1",
    marginBottom: 4,
  },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 6,
  },
  gridCell: {
    width: 24,
    height: 24,
    borderWidth: 0.7,
    borderColor: "#94A3B8",
    marginRight: -0.7,
    marginBottom: 4,
  },
  answerLines: {
    borderBottomWidth: 0.8,
    borderBottomColor: "#94A3B8",
    borderStyle: "dashed",
    height: 20,
    marginBottom: 4,
  },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 36,
    right: 36,
    textAlign: "center",
    fontSize: 8,
    color: "#94A3B8",
  },
});

export function PdfExamDocument({
  exam,
  includeAnswerKey,
}: {
  exam: GeneratedEssayExam;
  includeAnswerKey: boolean;
}) {
  return (
    <Document title={`De_Tu_Luan_${exam.examCode}`}>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.headerBox}>
          <Text style={styles.title}>DE KIEM TRA TU LUAN TIENG NHAT — DEKIRU NIHONGO</Text>
          <Text style={styles.subtitle}>
            {exam.bookTitle} | Pham vi: {exam.lessonSummary}
          </Text>
          <View style={styles.metaRow}>
            <Text>Ma de: {exam.examCode}</Text>
            <Text>Do kho: {exam.difficulty.toUpperCase()}</Text>
            <Text>Thoi gian: {exam.durationMinutes} phut</Text>
            <Text>Tong diem: {exam.totalPoints}</Text>
          </View>
          <View style={styles.studentRow}>
            <Text>Ho va ten: ......................................................</Text>
            <Text>Ngay lam bai: ....../....../2026</Text>
            <Text>Diem: ......./{exam.totalPoints}</Text>
          </View>
        </View>

        {/* Sections */}
        {exam.sections.map((section, sIdx) => (
          <View key={sIdx}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{section.title}</Text>
              <Text style={styles.sectionSub}>{section.subtitle}</Text>
            </View>

            {section.items.map((item, qIdx) => (
              <View key={item.id} style={styles.questionBlock} wrap={false}>
                <Text style={styles.questionText}>
                  Cau {qIdx + 1} ({item.points} diem): {item.question}
                </Text>
                {item.hint && <Text style={styles.hintText}>Goi y: {item.hint}</Text>}

                {item.gridBoxes ? (
                  <View style={styles.gridContainer}>
                    {Array.from({ length: Math.min(item.gridBoxes, 40) }).map((_, idx) => (
                      <View key={idx} style={styles.gridCell} />
                    ))}
                  </View>
                ) : (
                  <View style={{ marginTop: 4 }}>
                    <View style={styles.answerLines} />
                    <View style={styles.answerLines} />
                    <View style={styles.answerLines} />
                  </View>
                )}
              </View>
            ))}
          </View>
        ))}

        <Text style={styles.footer} fixed>
          Dekiru 3D Japanese Studio — Ma de {exam.examCode}
        </Text>
      </Page>

      {includeAnswerKey && (
        <Page size="A4" style={styles.page}>
          <View style={styles.headerBox}>
            <Text style={styles.title}>DAP AN & HUONG DAN CHAM — MA DE {exam.examCode}</Text>
            <Text style={styles.subtitle}>
              {exam.bookTitle} ({exam.lessonSummary})
            </Text>
          </View>

          {exam.sections.map((section, sIdx) => (
            <View key={sIdx} style={{ marginBottom: 10 }}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{section.title}</Text>
              </View>
              {section.items.map((item, qIdx) => (
                <View key={item.id} style={{ marginBottom: 8 }}>
                  <Text style={{ fontSize: 9.5 }}>
                    Cau {qIdx + 1} ({item.points}d): {item.answer}
                  </Text>
                </View>
              ))}
            </View>
          ))}
        </Page>
      )}
    </Document>
  );
}
