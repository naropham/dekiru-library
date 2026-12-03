import { SeraSpinner } from "@/components/ui/SeraSpinner";

export default function Loading() {
  return (
    <div className="flex min-h-[55vh] items-center justify-center">
      <div className="card-3d flex flex-col items-center gap-3 px-8 py-6">
        <SeraSpinner className="w-12 text-orange-600" />
        <p className="text-xs font-medium text-zinc-600">Đang tải nội dung...</p>
      </div>
    </div>
  );
}
