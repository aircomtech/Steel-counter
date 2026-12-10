import { createPublicSupabaseClient } from "../supabase/server";
import { DEFAULT_SITE_DATA } from "./defaults";
import type {
  AboutSection,
  Achievement,
  FacilityItem,
  FooterSettings,
  HeroSlide,
  Milestone,
  NavigationItem,
  OfficeLocation,
  ProjectCategory,
  ProjectGalleryImage,
  ProjectItem,
  PublishedSiteData,
  QualityItem,
  QualityStandard,
  SeoSettings,
  ServiceItem,
  SiteSettings,
  WhyPebBenefit,
} from "./types";

const CLEAN_IMAGE_FALLBACKS: Record<string, string> = {
  "/facilities.jpg": "/steel-erection-aerial-01.jpeg",
  "/multitorch.jpg": "/multi-level-steel-frame-02.jpeg",
  "/hbeam.jpg": "/completed-industrial-facility.jpeg",
  "/automaticsaw.jpg": "/edible-oil-refinery.jpeg",
  "/new-project-dark-facility.jpeg": "/hero-industrial.png",
  "/boiler-house.jpg": "/completed-industrial-facility.jpeg",
  "/new-project-green-facility.jpeg": "/project-industrial-campus-clean.png",
  "/logistics-ware-house.jpg": "/factory.jpg",
  "/car-showroom.jpg": "/project-industrial-campus-clean.png",
  "/cold-storage.jpg": "/completed-industrial-facility.jpeg",
  "/decking-installation.jpeg": "/steel-erection-aerial-01.jpeg",
  "/feed-mill.jpg": "/edible-oil-refinery.jpeg",
  "/hmda-truck-dock-logistics-township.jpeg": "/project-industrial-campus-clean.png",
  "/multi-level-steel-frame-01.jpeg": "/multi-level-steel-frame-02.jpeg",
  "/netra-furniture-mall.jpeg": "/project-industrial-campus-clean.png",
  "/new-project-blue-facility.jpeg": "/factory.jpg",
  "/new-project-herbochem.png": "/new-project-herbochem.jpeg",
  "/new-project-multilevel-frame.jpeg": "/multi-level-steel-frame-02.jpeg",
  "/new-project-roofing-progress.jpeg": "/steel-erection-aerial-01.jpeg",
  "/new-project-steel-frame.jpeg": "/multi-level-steel-frame-02.jpeg",
  "/project-industrial-complex-aerial.jpeg": "/project-industrial-campus-clean.png",
  "/project-multistorey-facility.jpeg": "/multi-level-steel-frame-02.jpeg",
  "/project-preengineered-warehouse.jpeg": "/completed-industrial-facility.jpeg",
  "/project-process-plant.jpeg": "/edible-oil-refinery.jpeg",
  "/project-progress-aerial.jpeg": "/steel-erection-aerial-01.jpeg",
  "/refinery.jpg": "/edible-oil-refinery.jpeg",
  "/steel-erection-aerial-02.jpeg": "/steel-erection-aerial-01.jpeg",
  "/steel-rolling-mill.jpg": "/edible-oil-refinery.jpeg",
  "/steel-structure-erection.jpeg": "/steel-erection-aerial-01.jpeg",
  "/warehouse-cluster.jpeg": "/completed-industrial-facility.jpeg",
  "/warehouse-interior-racking.jpeg": "/hero-industrial.png",
};

function cleanImageUrl(url: string | null | undefined): string {
  if (!url) return "";
  return CLEAN_IMAGE_FALLBACKS[url] ?? url;
}

export async function getPublishedSiteData(): Promise<PublishedSiteData> {
  const client = createPublicSupabaseClient();
  if (!client) {
    return DEFAULT_SITE_DATA;
  }

  try {
    const [
      settingsRes,
      navRes,
      slidesRes,
      aboutRes,
      achievementsRes,
      milestonesRes,
      servicesRes,
      whyPebRes,
      facilitiesRes,
      qualityItemsRes,
      qualityStandardsRes,
      categoriesRes,
      projectsRes,
      galleryRes,
      officesRes,
      footerRes,
      seoRes,
    ] = await Promise.all([
      client.from("site_settings").select("*").eq("key", "default").maybeSingle(),
      client.from("navigation_items").select("*").eq("is_published", true).order("display_order", { ascending: true }),
      client.from("hero_slides").select("*").eq("is_published", true).order("display_order", { ascending: true }),
      client.from("about_sections").select("*").eq("key", "main").maybeSingle(),
      client.from("achievements").select("*").eq("is_published", true).order("display_order", { ascending: true }),
      client.from("milestones").select("*").eq("is_published", true).order("display_order", { ascending: true }),
      client.from("services").select("*").eq("is_published", true).order("display_order", { ascending: true }),
      client.from("why_peb_benefits").select("*").eq("is_published", true).order("display_order", { ascending: true }),
      client.from("facilities").select("*").eq("is_published", true).order("display_order", { ascending: true }),
      client.from("quality_items").select("*").eq("is_published", true).order("display_order", { ascending: true }),
      client.from("quality_standards").select("*").eq("is_published", true).order("display_order", { ascending: true }),
      client.from("project_categories").select("*").eq("is_published", true).order("display_order", { ascending: true }),
      client.from("projects").select("*").eq("is_published", true).order("display_order", { ascending: true }),
      client.from("project_gallery").select("*").order("display_order", { ascending: true }),
      client.from("office_locations").select("*").eq("is_published", true).order("display_order", { ascending: true }),
      client.from("footer_settings").select("*").eq("key", "default").maybeSingle(),
      client.from("seo_settings").select("*").eq("key", "default").maybeSingle(),
    ]);

    const galleryByProject = new Map<string, ProjectGalleryImage[]>();
    if (!galleryRes.error && galleryRes.data) {
      for (const img of galleryRes.data as ProjectGalleryImage[]) {
        const list = galleryByProject.get(img.project_id) ?? [];
        list.push(img);
        galleryByProject.set(img.project_id, list);
      }
    }

    const projects: ProjectItem[] =
      !projectsRes.error && projectsRes.data
        ? (projectsRes.data as ProjectItem[]).map((p) => ({
            ...p,
            cover_image_url: cleanImageUrl(p.cover_image_url),
            gallery: (galleryByProject.get(p.id) ?? []).map((g) => ({
              ...g,
              image_url: cleanImageUrl(g.image_url),
            })),
          }))
        : DEFAULT_SITE_DATA.projects.map((p) => ({
            ...p,
            cover_image_url: cleanImageUrl(p.cover_image_url),
          }));

    return {
      settings:
        !settingsRes.error && settingsRes.data
          ? (settingsRes.data as SiteSettings)
          : DEFAULT_SITE_DATA.settings,
      navigation:
        !navRes.error && navRes.data
          ? (navRes.data as NavigationItem[])
          : DEFAULT_SITE_DATA.navigation,
      heroSlides:
        !slidesRes.error && slidesRes.data
          ? (slidesRes.data as HeroSlide[]).map((s) => ({
              ...s,
              desktop_image_url: cleanImageUrl(s.desktop_image_url),
              mobile_image_url: s.mobile_image_url
                ? cleanImageUrl(s.mobile_image_url)
                : null,
            }))
          : DEFAULT_SITE_DATA.heroSlides,
      about:
        !aboutRes.error && aboutRes.data
          ? (aboutRes.data as AboutSection)
          : DEFAULT_SITE_DATA.about,
      achievements:
        !achievementsRes.error && achievementsRes.data
          ? (achievementsRes.data as Achievement[])
          : DEFAULT_SITE_DATA.achievements,
      milestones:
        !milestonesRes.error && milestonesRes.data
          ? (milestonesRes.data as Milestone[])
          : DEFAULT_SITE_DATA.milestones,
      services:
        !servicesRes.error && servicesRes.data
          ? (servicesRes.data as ServiceItem[])
          : DEFAULT_SITE_DATA.services,
      whyPebBenefits:
        !whyPebRes.error && whyPebRes.data
          ? (whyPebRes.data as WhyPebBenefit[])
          : DEFAULT_SITE_DATA.whyPebBenefits,
      facilities:
        !facilitiesRes.error && facilitiesRes.data
          ? (facilitiesRes.data as FacilityItem[]).map((f) => ({
              ...f,
              image_url: f.image_url ? cleanImageUrl(f.image_url) : null,
            }))
          : DEFAULT_SITE_DATA.facilities,
      qualityItems:
        !qualityItemsRes.error && qualityItemsRes.data
          ? (qualityItemsRes.data as QualityItem[])
          : DEFAULT_SITE_DATA.qualityItems,
      qualityStandards:
        !qualityStandardsRes.error && qualityStandardsRes.data
          ? (qualityStandardsRes.data as QualityStandard[])
          : DEFAULT_SITE_DATA.qualityStandards,
      projectCategories:
        !categoriesRes.error && categoriesRes.data
          ? (categoriesRes.data as ProjectCategory[])
          : DEFAULT_SITE_DATA.projectCategories,
      projects,
      offices:
        !officesRes.error && officesRes.data
          ? (officesRes.data as OfficeLocation[])
          : DEFAULT_SITE_DATA.offices,
      footer:
        !footerRes.error && footerRes.data
          ? (footerRes.data as FooterSettings)
          : DEFAULT_SITE_DATA.footer,
      seo:
        !seoRes.error && seoRes.data
          ? (seoRes.data as SeoSettings)
          : DEFAULT_SITE_DATA.seo,
    };
  } catch {
    return DEFAULT_SITE_DATA;
  }
}

export async function getPublishedSeoSettings(): Promise<SeoSettings> {
  const client = createPublicSupabaseClient();
  if (!client) return DEFAULT_SITE_DATA.seo;

  try {
    const { data, error } = await client
      .from("seo_settings")
      .select("*")
      .eq("key", "default")
      .maybeSingle();

    if (error || !data) return DEFAULT_SITE_DATA.seo;
    return data as SeoSettings;
  } catch {
    return DEFAULT_SITE_DATA.seo;
  }
}
