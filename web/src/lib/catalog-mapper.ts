import type {
  AdminDatabase,
  AdminPartner,
  AdminPartnerId,
  AdminSettings,
  CatalogItem,
  PublicCatalog,
  PublicContact,
  PublicOffer,
  PublicPartner,
  PublicPartnerId,
} from "../types/domain.ts";
import { seed } from "../data/seed.ts";
import {
  initialAdminCatalog,
  initialAdminPartners,
} from "../mocks/admin-seed.ts";

export const partnerToPublic: Record<AdminPartnerId, PublicPartnerId> = {
  A: "masaz",
  B: "fitness",
  C: "hotel",
};
export const partnerToAdmin: Record<PublicPartnerId, AdminPartnerId> = {
  masaz: "A",
  fitness: "B",
  hotel: "C",
};

type CatalogSource = Pick<AdminDatabase, "catalog" | "partners"> & {
  settings?: Partial<AdminSettings>;
};

export function toPublicCatalog(database: CatalogSource): PublicCatalog {
  const items = database.catalog
    .filter((item) => item.published)
    .map((item): PublicOffer => {
      const original = (seed.vouchers as unknown as PublicOffer[]).find(
        (voucher) => voucher.id === item.id,
      );
      const base: PublicOffer = {
        ...original,
        id: item.id,
        type: item.type,
        name: original?.name || item.name,
        description: item.description,
        price: item.price,
        validityMonths: item.validityMonths,
      };
      if (item.type === "single")
        return {
          ...base,
          partnerId: partnerToPublic[item.partnerId!],
          duration: original?.duration || "",
          includes: original?.includes || [item.name],
          services: original?.services || [
            { partnerId: partnerToPublic[item.partnerId!], name: item.name },
          ],
        };
      const components = (item.components || []).map((id) => {
        const service = database.catalog.find((entry) => entry.id === id)!;
        const partnerId = partnerToPublic[service.partnerId!];
        const previous = original?.components?.find(
          (component) => component.partnerId === partnerId,
        );
        return {
          catalogId: service.id,
          partnerId,
          short:
            previous?.short ||
            { A: "Masaż", B: "Trening", C: "Hotel" }[service.partnerId!],
          service: service.name,
        };
      });
      return {
        ...base,
        components,
        regularPrice: (item.components || []).reduce(
          (sum, id) =>
            sum +
            (database.catalog.find((service) => service.id === id)?.price || 0),
          0,
        ),
      };
    });
  const partners = database.partners.map((partner): PublicPartner => ({
    ...(seed.partners as PublicPartner[]).find(
      (original) => original.id === partnerToPublic[partner.id],
    ),
    id: partnerToPublic[partner.id],
    name: partner.name,
    address: partner.address,
  }));
  return {
    items,
    partners,
    contact: toPublicContact(database.settings?.contact),
    mode: "demo",
  };
}

// Only the customer-facing contact fields leave the panel — the internal
// operations e-mail and commission stay private.
export function toPublicContact(
  contact: Partial<PublicContact> | undefined,
): PublicContact {
  const pick = (value: unknown, max: number) =>
    typeof value === "string" ? value.trim().slice(0, max) : "";
  return {
    email: pick(contact?.email, 120),
    phone: pick(contact?.phone, 40),
    hours: pick(contact?.hours, 80),
  };
}

export function getInitialPublicCatalog(): PublicCatalog {
  return toPublicCatalog({
    catalog: initialAdminCatalog as CatalogItem[],
    partners: initialAdminPartners as AdminPartner[],
  });
}
