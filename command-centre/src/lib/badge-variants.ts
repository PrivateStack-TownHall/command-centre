export const badgeVariants = {
  coffee: `
    bg-gradient-to-r
    from-[#8B5E3C]/15
    to-[#D6B98C]/25
    text-[#8B5E3C]
  `,

  restaurant: `
    bg-gradient-to-r
    from-[#7F1D1D]/15
    to-[#DC2626]/10
    text-[#7F1D1D]
  `,

  ecommerce: `
    bg-gradient-to-r
    from-[#22C55E]/15
    to-[#86EFAC]/25
    text-[#22C55E]
  `,

  burger: `
    bg-gradient-to-r
    from-[#DC2626]/15
    to-[#FCA5A5]/25
    text-[#DC2626]
  `,

  mart: `
    bg-gradient-to-r
    from-[#2563EB]/15
    to-[#93C5FD]/25
    text-[#2563EB]
  `,

  pineapple: `
    bg-gradient-to-r
    from-[#EAB308]/20
    to-[#FEF08A]/35
    text-[#A16207]
  `,

  employee: `
    bg-gradient-to-r
    from-[#4F46E5]/15
    to-[#A5B4FC]/25
    text-[#4F46E5]
  `,

  pink: `
    bg-gradient-to-r
    from-[#EC4899]/15
    to-[#F9A8D4]/25
    text-[#EC4899]
  `,

  medieval: `
    bg-gradient-to-r
    from-[#D6896C]/20
    to-[#F5E1D8]/45
    text-[#9A5238]
  `,

  leather: `
    bg-gradient-to-r
    from-[#92400E]/15
    to-[#D6B98C]/25
    text-[#92400E]
  `,

  waretrack: `
    bg-gradient-to-r
    from-[#14B8A6]/15
    to-[#99F6E4]/30
    text-[#0F766E]
  `,

  nomad: `
    bg-gradient-to-r
    from-[#0891B2]/15
    to-[#A5F3FC]/30
    text-[#0E7490]
  `,
} as const;

export type BadgeColor = keyof typeof badgeVariants;
