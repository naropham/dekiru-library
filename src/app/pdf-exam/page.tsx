import { PdfExamStudio } from "@/components/pdf/PdfExamStudio";

export default function PdfExamPage() {
  return (
    <PdfExamStudio
      defaultBookSlug="so-cap"
      defaultLessonNumbers={[1, 2, 3]}
      showPageHeader
    />
  );
}
