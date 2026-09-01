export function Toast({ message }: { message: string }) {
  return (
    <div className="fixed bottom-6 left-1/2 z-30 -translate-x-1/2 rounded-full bg-gray-900 px-5 py-3 text-sm font-medium text-white shadow-lg">
      {message}
    </div>
  )
}
