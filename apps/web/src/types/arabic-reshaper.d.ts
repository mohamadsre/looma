declare module 'arabic-reshaper' {
  const pkg: {
    convertArabic: (text: string) => string;
    convertArabicBack: (text: string) => string;
  };
  export default pkg;
}
