export function Logo({
  className = 'w-9 h-9',
  bgColor: _bgColor,
  accentColor: _accentColor,
  highlightColor: _highlightColor,
}: {
  className?: string;
  bgColor?: string;
  accentColor?: string;
  highlightColor?: string;
}) {
  return (
    <img
      src="/assets/aistudio/file_000000005c588211b0239491058506d1_d0d688ee.jpg"
      alt="NagrikSewa · नागरिक सेवा"
      className={`${className} rounded-xl object-cover shadow-xs ring-1 ring-[#C9A45C]/55 bg-white`}
      loading="eager"
      decoding="async"
    />
  );
}
