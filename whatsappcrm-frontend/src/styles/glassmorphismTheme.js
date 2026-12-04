/**
 * Glassmorphism Theme Tokens & Design System
 * Inspired by Reference Images: Sky Blue Luminous Frosted Glass UI
 * 
 * Palette:
 * - Sky Blue: #61C1F5
 * - Soft Blue: #8ED1F6
 * - Glass Surface: #C9E7F6
 * - Card Surface: #E2F2FD
 * - Light Surface: #E9F5FE
 * - Primary Accent: #0085F5
 * - Primary Text: #182B36
 * - Secondary Text: #627D8C
 */

export const glassTokens = {
    colors: {
        skyBlue: '#61C1F5',
        softBlue: '#8ED1F6',
        glassSurface: '#C9E7F6',
        cardSurface: '#E2F2FD',
        lightSurface: '#E9F5FE',
        primaryAccent: '#0085F5',
        primaryHover: '#0072D6',
        primaryText: '#182B36',
        secondaryText: '#627D8C',
        subtleText: '#8FA7B5',
        borderGlass: 'rgba(255, 255, 255, 0.75)',
        borderGlassSubtle: 'rgba(255, 255, 255, 0.50)',
        borderCard: 'rgba(200, 230, 248, 0.60)',
        shadowSoft: '0 12px 32px rgba(30, 110, 180, 0.10)',
        shadowCard: '0 8px 24px rgba(30, 110, 180, 0.08)',
        shadowFloating: '0 20px 50px rgba(10, 90, 160, 0.14)',
        successGreen: '#10B981',
        warningAmber: '#F59E0B',
        dangerRed: '#EF4444',
    },

    // Background Canvas Styling for Public Pages
    pageBackground: "bg-gradient-to-br from-[#61C1F5] via-[#8ED1F6] to-[#C9E7F6] text-[#182B36]",
    
    // Abstract Ambient Background Glows
    ambientGlowPrimary: "w-[500px] h-[500px] bg-[#0085F5]/20 rounded-full blur-[110px] pointer-events-none mix-blend-multiply",
    ambientGlowSecondary: "w-[600px] h-[600px] bg-[#61C1F5]/40 rounded-full blur-[130px] pointer-events-none",
    ambientGlowWhite: "w-[450px] h-[450px] bg-white/60 rounded-full blur-[90px] pointer-events-none",

    // Structural Glass Containers
    navigationBar: "bg-white/65 backdrop-blur-xl border-b border-white/70 shadow-[0_4px_24px_rgba(30,110,180,0.06)]",
    navigationMobile: "bg-white/90 backdrop-blur-2xl border-b border-white/80 shadow-[0_10px_30px_rgba(30,110,180,0.12)]",
    
    // Cards & Surfaces
    cardHero: "bg-white/70 backdrop-blur-2xl border border-white/80 rounded-[28px] shadow-[0_20px_50px_rgba(30,110,180,0.12)]",
    cardGlass: "bg-white/75 backdrop-blur-xl border border-white/80 rounded-2xl shadow-[0_8px_24px_rgba(30,110,180,0.08)] hover:bg-white/90 hover:shadow-[0_14px_36px_rgba(30,110,180,0.14)] hover:border-white transition-all duration-300",
    cardIce: "bg-[#E2F2FD]/70 backdrop-blur-lg border border-white/80 rounded-2xl shadow-[0_6px_20px_rgba(30,110,180,0.07)]",
    cardLight: "bg-[#E9F5FE]/80 backdrop-blur-md border border-white/90 rounded-2xl shadow-[0_4px_16px_rgba(30,110,180,0.05)]",
    cardSolidWhite: "bg-white/90 backdrop-blur-md border border-white rounded-2xl shadow-[0_8px_24px_rgba(30,110,180,0.08)]",

    // Interactive Buttons
    buttonPrimary: "px-7 py-3.5 bg-[#0085F5] hover:bg-[#0072D6] text-white rounded-xl text-xs font-black uppercase tracking-widest shadow-[0_8px_24px_rgba(0,133,245,0.28)] hover:shadow-[0_12px_28px_rgba(0,133,245,0.40)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 flex items-center justify-center gap-2",
    buttonSecondary: "px-7 py-3.5 bg-white/75 hover:bg-white text-[#182B36] border border-white/90 rounded-xl text-xs font-black uppercase tracking-widest shadow-[0_4px_16px_rgba(30,110,180,0.08)] hover:shadow-[0_8px_24px_rgba(30,110,180,0.14)] hover:-translate-y-0.5 active:translate-y-0 backdrop-blur-md transition-all duration-200 flex items-center justify-center gap-2",
    buttonGhost: "px-5 py-2.5 text-[#182B36] hover:text-[#0085F5] hover:bg-white/50 rounded-xl text-xs font-bold transition-all duration-200",
    
    // Inputs & Search
    inputSearch: "w-full bg-white/80 backdrop-blur-md border border-white/90 rounded-xl py-3 px-4 text-xs font-bold text-[#182B36] placeholder-[#8FA7B5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0085F5]/40 focus:border-[#0085F5]/50 shadow-[0_2px_10px_rgba(30,110,180,0.04)] transition-all",
    
    // Badges & Status Pills
    pillAccent: "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0085F5]/10 border border-[#0085F5]/25 text-[#0085F5] text-[10px] font-black uppercase tracking-wider",
    pillGreen: "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10B981]/15 border border-[#10B981]/30 text-[#059669] text-[10px] font-black uppercase tracking-wider",
    pillRed: "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EF4444]/15 border border-[#EF4444]/30 text-[#DC2626] text-[10px] font-black uppercase tracking-wider",
    pillIce: "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E2F2FD] border border-white/80 text-[#182B36] text-[10px] font-bold uppercase tracking-wider",

    // Typography helpers
    heading1: "text-4xl sm:text-5xl md:text-6xl lg:text-[68px] font-black text-[#182B36] tracking-tight leading-[1.08]",
    heading2: "text-3xl md:text-4xl lg:text-5xl font-black text-[#182B36] tracking-tight leading-tight",
    heading3: "text-lg md:text-xl font-black text-[#182B36] tracking-tight",
    bodyLarge: "text-base md:text-lg text-[#627D8C] font-medium leading-relaxed",
    bodyMedium: "text-sm md:text-base text-[#627D8C] font-medium leading-relaxed",
    bodySmall: "text-xs md:text-sm text-[#627D8C] font-medium leading-relaxed",
    caption: "text-[10px] sm:text-[11px] font-black uppercase tracking-widest text-[#7C95A6]",

    // Footer Styling
    footer: "bg-[#E9F5FE]/80 backdrop-blur-xl border-t border-white/80 text-[#627D8C]"
};

export default glassTokens;
