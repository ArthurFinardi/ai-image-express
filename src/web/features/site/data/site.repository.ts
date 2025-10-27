import type { ISiteRepository } from "../domain/site.repository.ts";
import type { SiteContent } from "../domain/entities/site.entity.ts";

export class SiteRepository implements ISiteRepository {
  getContent(): Promise<SiteContent> {
    return Promise.resolve({
      hero: {
        title: "Transforme e reviva histórias em minutos",
        subtitle: "Somos especialistas em recuperar fotos antigas.",
        ctaLabel: "Quero restaurar minhas fotos",
        ctaHref: "/signup",
        secondaryActionLabel: "Atendimento via WhatsApp",
        secondaryActionHref: "https://wa.me/5511999999999",
        highlightCode: [
          "Criar retratos profissionais, animar lembranças e entregar tudo rapidamente pelo WhatsApp",
        ],
      },
      features: [
        {
          id: "restoration",
          title: "Restauração de fotos antigas",
          description:
            "Reparos detalhados, remoção de manchas e reconstrução de cores para resgatar memórias familiares.",
          image: "/images/restauro.png",
        },
        {
          id: "profile",
          title: "Retratos profissionais",
          description:
            "Fotos perfeitas para LinkedIn, currículos e apresentações, produzidas sem estúdio físico.",
          image: "/images/profissional.png",
        },
        {
          id: "animation",
          title: "Animação de fotos",
          description:
            "Dê vida a imagens estáticas com movimentos sutis e emocionantes para compartilhar com quem você ama.",
          image: "/images/animation.png",
        },
      ],
      whatsappHero: {
        id: "whatsapp",
        title: "Fluxo simplificado pelo WhatsApp",
        description:
          "Envio, aprovação e entrega diretamente no aplicativo. Sem logins complicados ou burocracia.",
        image: "/images/whatsapp.png",
      },
      callout: {
        eyebrow: "Por que Image Express?",
        title:
          "Tecnologia humana para preservar memórias e criar novas histórias.",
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
  }
}

export const createSiteRepository = (): ISiteRepository => new SiteRepository();
