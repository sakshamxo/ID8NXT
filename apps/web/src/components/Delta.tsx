export function Delta({ text }: { text: string }) {
  return (
    <span className="block text-[max(.75rem,.87em)] text-sub group-[.urgent]:text-alert group-[.urgent]:font-medium">
      {text}
    </span>
  );
}
