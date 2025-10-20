import type { SiteViewModel } from "../models/site.models.ts";

/**
 * Dados mockados para o site público.
 * Substitua por integrações reais conforme o produto evoluir.
 */
export const loadSiteViewModel = (): SiteViewModel => ({
  hero: {
    title: "Image Express: transforme e reviva histórias em minutos",
    subtitle:
      "Somos especialistas em recuperar fotos antigas, criar retratos profissionais, animar lembranças e entregar tudo rapidamente pelo WhatsApp.",
    ctaLabel: "Quero restaurar minhas fotos",
    ctaHref: "/signup",
    secondaryActionLabel: "Atendimento via WhatsApp",
    secondaryActionHref: "https://wa.me/5511999999999",
    highlightCode: [
      "1. Envie suas fotos pelo WhatsApp",
      "2. Escolha o serviço desejado",
      "3. Receba tudo tratado e seguro",
    ],
  },
  features: [
    {
      id: "restoration",
      title: "Restauro de fotos antigas",
      description:
        "Reparos detalhados, remoção de manchas e reconstrução de cores para resgatar memórias familiares.",
      icon: "🕰️",
    },
    {
      id: "profile",
      title: "Retratos profissionais",
      description:
        "Fotos perfeitas para LinkedIn, currículos e apresentações, produzidas sem estúdio físico.",
      icon: "📸",
    },
    {
      id: "animation",
      title: "Animação de fotos",
      description:
        "Dê vida a imagens estáticas com movimentos sutis e emocionantes para compartilhar com quem você ama.",
      icon: "✨",
    },
    {
      id: "whatsapp",
      title: "Fluxo simplificado pelo WhatsApp",
      description:
        "Envio, aprovação e entrega diretamente no aplicativo. Sem logins complicados ou burocracia.",
      icon: "💬",
    },
  ],
  callout: {
    eyebrow: "Por que Image Express?",
    title: "Tecnologia humana para preservar memórias e criar novas histórias.",
    description:
      "Nossa equipe combina inteligência artificial com curadoria manual para garantir resultados incríveis, com privacidade e entrega segura em poucas horas.",
  },
  testimonial: {
    quote:
      "Enviei as fotos antigas da minha família e recebi versões restauradas e animadas no mesmo dia. Atendimento impecável pelo WhatsApp!",
    author: "Mariana Costa",
    role: "Cliente Image Express",
  },
  communityLinks: [
    { label: "Como funciona", href: "/docs" },
    { label: "Planos e preços", href: "/pricing" },
    { label: "Suporte via WhatsApp", href: "https://wa.me/5511999999999" },
    { label: "Termos e privacidade", href: "/legal" },
  ],
});
