import { useEffect, useMemo, useRef, useState } from "react";
import type { SubmitEvent } from "react";
import {
  productsRouteResponseSchema,
  type ChariowProduct,
} from "../lib/chariow-schemas";
import { checkoutActionResponseSchema } from "../lib/checkout-schemas";
import { formatProductPrice } from "../lib/format-price";
import { getProductPromotion } from "../lib/product-pricing";
import {
  descriptionBlocks,
  descriptionEntries,
  descriptionText,
  publicBookName,
  publicCategoryLabel,
} from "../lib/product-content";
import { createWhatsAppUrl } from "../lib/whatsapp";

interface CatalogProps {
  initialBooks: ChariowProduct[];
  initialCursor: string | null;
  initialError: string | null;
  modalProductId?: string;
}

function productSummary(description: string | null): string | null {
  const summary = descriptionEntries(description).find(
    ({ text, isListItem }) =>
      !isListItem &&
      !/^(?:📘\s*)?format\s*:/i.test(text) &&
      !/^(?:📱|⚡)/u.test(text),
  );
  return summary?.text ?? null;
}

function productHighlights(description: string | null): string[] {
  return descriptionEntries(description)
    .filter((entry) => entry.isListItem)
    .map((entry) => entry.text)
    .slice(0, 3);
}

function productFormat(description: string | null): string | null {
  const formatEntry = descriptionEntries(description).find(({ text }) =>
    /\bformat\s*:/i.test(text),
  );
  const match = formatEntry?.text.match(/\bformat\s*:\s*(.+)$/i);

  return match?.[1]?.trim() || null;
}

function productAccessMode(mode: ChariowProduct["access_mode"]): string | null {
  if (!mode) {
    return null;
  }
  if (mode.value === "download") {
    return "Téléchargement";
  }
  return mode.label;
}

function productFormatLabel(book: ChariowProduct): string | null {
  const details = [
    productFormat(book.description),
    productAccessMode(book.access_mode),
  ].filter((detail): detail is string => Boolean(detail));
  return details.length > 0 ? details.join(" · ") : null;
}

function promotionDeadline(value: string | null | undefined): string | null {
  if (!value || !/(?:Z|[+-]\d{2}:\d{2})$/i.test(value)) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const formatted = new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(date);
  return `${formatted} UTC`;
}

function canStartCheckout(book: ChariowProduct): boolean {
  const available = book.quantity === null || book.quantity.remaining.value > 0;
  return (
    available &&
    book.pricing.type !== "what_you_want" &&
    !book.has_variant_pricing
  );
}

function unavailableReason(book: ChariowProduct): string {
  if (book.quantity && book.quantity.remaining.value === 0) {
    return "Ce livre est actuellement indisponible.";
  }
  if (book.has_variant_pricing) {
    return "Les variantes de prix ne peuvent pas encore être choisies depuis cette vitrine.";
  }
  if (book.pricing.type === "what_you_want") {
    return "Ce tarif n’est pas disponible via notre parcours d’achat.";
  }
  return "";
}

function ProductPricing({
  book,
  showDiscount = false,
  showDeadline = false,
}: {
  book: ChariowProduct;
  showDiscount?: boolean;
  showDeadline?: boolean;
}) {
  const promotion = getProductPromotion(book);
  const deadline =
    promotion && showDeadline ? promotionDeadline(book.on_sale_until) : null;

  return (
    <div className="product-pricing">
      <div className="product-pricing-current">
        <span
          className="book-price"
          aria-label={`Prix : ${book.is_free ? "gratuit" : formatProductPrice(book.pricing.current_price.value, book.pricing.current_price.currency)}`}
        >
          {book.is_free
            ? "Gratuit"
            : formatProductPrice(
                book.pricing.current_price.value,
                book.pricing.current_price.currency,
              )}
        </span>
        {promotion && showDiscount && (
          <span className="product-discount">−{promotion.discount}</span>
        )}
      </div>
      {promotion && (
        <del className="product-price-reference">
          {promotion.referencePrice}
        </del>
      )}
      {deadline && (
        <p className="product-promotion-deadline">
          Promotion jusqu’au {deadline}
        </p>
      )}
    </div>
  );
}

function ProductDescription({
  description,
}: {
  description: string | null;
}) {
  const blocks = descriptionBlocks(description);
  if (blocks.length === 0) {
    return null;
  }

  return (
    <div className="dialog-description">
      {blocks.map((block, index) =>
        block.type === "list" ? (
          <ul key={`list-${index}`}>
            {block.items.map((item, itemIndex) => (
              <li key={`${index}-${itemIndex}`}>{item}</li>
            ))}
          </ul>
        ) : (
          <p key={`paragraph-${index}`}>{block.text}</p>
        ),
      )}
    </div>
  );
}

function ProductSignals({ book }: { book: ChariowProduct }) {
  const signals: string[] = [];
  const ratings = book.rating?.total_ratings;
  const sales = book.sales_count;

  if (ratings && ratings.value > 0) {
    signals.push(`${ratings.formatted} avis`);
    const positivePercentage = book.rating?.thumbs_up_percentage;
    if (
      book.rating?.thumbs_up_count &&
      positivePercentage &&
      /^\d+(?:[.,]\d+)?%$/.test(positivePercentage)
    ) {
      signals.push(`${positivePercentage} d’avis positifs`);
    }
  }
  if (sales && sales.value > 0) {
    signals.push(`${sales.formatted} ventes`);
  }

  if (signals.length === 0) {
    return null;
  }

  return (
    <ul className="product-signals" aria-label="Avis et ventes">
      {signals.map((signal) => (
        <li key={signal}>{signal}</li>
      ))}
    </ul>
  );
}

function BookCard({
  book,
  onOpen,
}: {
  book: ChariowProduct;
  onOpen: (book: ChariowProduct) => void;
}) {
  const cover = book.pictures.cover ?? book.pictures.thumbnail;
  const format = productFormatLabel(book);
  const highlights = productHighlights(book.description);
  const summary = productSummary(book.description);
  const promotion = getProductPromotion(book);
  const soldOut = book.quantity !== null && book.quantity.remaining.value === 0;

  return (
    <article className="book-card">
      <div className="book-card-visual">
        <button
          className="book-cover-button"
          type="button"
          onClick={() => onOpen(book)}
          aria-label={`Découvrir ${publicBookName(book.name)}`}
        >
          <span className="book-cover">
            {cover ? (
              <img
                src={cover}
                alt={`Couverture de ${publicBookName(book.name)}`}
                width="480"
                height="600"
                loading="lazy"
              />
            ) : (
              <span className="cover-missing">
                <span className="cover-missing-mark" aria-hidden="true">PGD</span>
                Couverture indisponible
              </span>
            )}
            <span className="cover-open-hint" aria-hidden="true">Ouvrir la fiche <span>↗</span></span>
          </span>
        </button>
        {promotion && (
          <span className="product-sale-badge">−{promotion.discount}</span>
        )}
      </div>
      <div className="book-card-info">
        <div className="book-card-meta">
          <span className="product-category">
            {publicCategoryLabel(book.category.value, book.category.label)}
          </span>
          {format && (
            <span className="product-format">{format}</span>
          )}
          {soldOut && <span className="book-availability">Indisponible</span>}
        </div>
        <h3 className="book-card-title font-display">
          {publicBookName(book.name)}
        </h3>
        {summary && <p className="book-description">{summary}</p>}
        {highlights.length > 0 && (
          <div className="product-highlights">
            <p className="product-highlights-title">Dans cette ressource</p>
            <ul>
              {highlights.map((highlight) => (
                <li key={highlight}>{highlight}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="book-card-footer">
          <ProductPricing book={book} />
          <a
            className="text-link product-card-action"
            href={`/produits/${encodeURIComponent(book.id)}`}
            aria-label={`Voir la fiche complète de ${publicBookName(book.name)}`}
          >
            Voir la fiche complète <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </article>
  );
}

export function Catalog({
  initialBooks,
  initialCursor,
  initialError,
  modalProductId,
}: CatalogProps) {
  const [books, setBooks] = useState(initialBooks);
  const [nextCursor, setNextCursor] = useState(initialCursor);
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedBook, setSelectedBook] = useState<ChariowProduct | null>(null);
  const [checkoutView, setCheckoutView] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: "error" | "success";
    message: string;
  } | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const catalogError = initialError;
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [stickyPurchaseVisible, setStickyPurchaseVisible] = useState(false);
  const [stickyPurchaseHasAppeared, setStickyPurchaseHasAppeared] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogContentRef = useRef<HTMLDivElement>(null);
  const purchaseBlockRef = useRef<HTMLDivElement>(null);
  const modalTriggerBook = modalProductId
    ? initialBooks.find((book) => book.id === modalProductId)
    : null;

  if (modalProductId && !modalTriggerBook) {
    throw new Error("Le produit à afficher dans le modal doit être fourni au catalogue.");
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    if (selectedBook && dialog && !dialog.open) {
      dialog.showModal();
    } else if (!selectedBook && dialog?.open) {
      dialog.close();
    }
  }, [selectedBook]);

  useEffect(() => {
    const root = dialogContentRef.current;
    const purchaseBlock = purchaseBlockRef.current;
    const supportsIntersectionObserver =
      typeof window.IntersectionObserver === "function";

    setStickyPurchaseVisible(false);
    setStickyPurchaseHasAppeared(false);

    if (
      !selectedBook ||
      checkoutView ||
      !canStartCheckout(selectedBook) ||
      !root ||
      !purchaseBlock
    ) {
      return;
    }

    root.scrollTop = 0;

    const updateVisibility = (visible: boolean) => {
      if (visible) {
        setStickyPurchaseHasAppeared(true);
      }
      setStickyPurchaseVisible((current) =>
        current === visible ? current : visible,
      );
    };

    const handleScroll = () => {
      if (root.scrollTop <= 0) {
        updateVisibility(false);
        return;
      }

      const rootBounds = root.getBoundingClientRect();
      const blockBounds = purchaseBlock.getBoundingClientRect();
      const blockIsVisible =
        blockBounds.bottom > rootBounds.top &&
        blockBounds.top < rootBounds.bottom;

      updateVisibility(!blockIsVisible);
    };

    root.addEventListener("scroll", handleScroll, { passive: true });

    let observer: IntersectionObserver | null = null;
    if (supportsIntersectionObserver) {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting && entry.intersectionRatio > 0) {
              updateVisibility(false);
            } else if (root.scrollTop > 0) {
              updateVisibility(true);
            } else {
              updateVisibility(false);
            }
          }
        },
        { root, threshold: 0 },
      );
      observer.observe(purchaseBlock);
    } else {
      window.addEventListener("resize", handleScroll);
      handleScroll();
    }

    return () => {
      observer?.disconnect();
      root.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [selectedBook, checkoutView]);

  const categories = useMemo(
    () =>
      Array.from(
        new Map(
          books.map((book) => [
            book.category.value,
            publicCategoryLabel(book.category.value, book.category.label),
          ]),
        ),
        ([value, label]) => ({ value, label }),
      ),
    [books],
  );

  const visibleBooks = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("fr");
    return books.filter((book) => {
      const matchesCategory =
        selectedCategory === "all" || book.category.value === selectedCategory;
      const matchesQuery =
        !normalizedQuery ||
        `${book.name} ${descriptionText(book.description)}`
          .toLocaleLowerCase("fr")
          .includes(normalizedQuery);
      return matchesCategory && matchesQuery;
    });
  }, [books, query, selectedCategory]);

  function openBook(book: ChariowProduct, startAtCheckout = false) {
    setStickyPurchaseVisible(false);
    setStickyPurchaseHasAppeared(false);
    setSelectedBook(book);
    setCheckoutView(startAtCheckout && canStartCheckout(book));
    setFeedback(null);
  }

  function closeDialog() {
    setStickyPurchaseVisible(false);
    setSelectedBook(null);
    setCheckoutView(false);
    setFeedback(null);
  }

  function beginCheckout() {
    setStickyPurchaseVisible(false);
    setCheckoutView(true);
    setFeedback(null);
  }

  async function loadMore() {
    if (!nextCursor || isLoadingMore) {
      return;
    }

    setIsLoadingMore(true);
    setLoadError(null);

    try {
      const params = new URLSearchParams({ cursor: nextCursor });
      const response = await fetch(`/api/products?${params.toString()}`);
      const payload: unknown = await response.json();
      const parsed = productsRouteResponseSchema.safeParse(payload);

      if (!parsed.success || !response.ok) {
        const errorPayload =
          typeof payload === "object" && payload !== null && "error" in payload
            ? payload.error
            : null;
        setLoadError(
          typeof errorPayload === "string"
            ? errorPayload
            : "Impossible de charger les livres suivants.",
        );
        return;
      }

      setBooks((current) => {
        const knownIds = new Set(current.map((book) => book.id));
        return [
          ...current,
          ...parsed.data.products.filter((book) => !knownIds.has(book.id)),
        ];
      });
      setNextCursor(parsed.data.nextCursor);
    } catch {
      setLoadError("Impossible de charger la librairie. Réessayez dans un instant.");
    } finally {
      setIsLoadingMore(false);
    }
  }

  async function submitCheckout(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedBook || isSubmitting) {
      return;
    }

    const formData = new FormData(event.currentTarget);
    const body = {
      productId: selectedBook.id,
      email: String(formData.get("email") ?? ""),
      firstName: String(formData.get("firstName") ?? ""),
      lastName: String(formData.get("lastName") ?? ""),
      phoneNumber: String(formData.get("phoneNumber") ?? ""),
      phoneCountryCode: String(formData.get("phoneCountryCode") ?? ""),
    };

    setFeedback(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload: unknown = await response.json();
      const parsed = checkoutActionResponseSchema.safeParse(payload);

      if (!parsed.success) {
        setFeedback({
          kind: "error",
          message: "La réponse ne peut pas être interprétée. Réessayez dans un instant.",
        });
        return;
      }
      if (parsed.data.status === "error") {
        setFeedback({ kind: "error", message: parsed.data.error });
        return;
      }
      if (!response.ok) {
        setFeedback({
          kind: "error",
          message: "Impossible de démarrer votre achat. Réessayez dans un instant.",
        });
        return;
      }
      if (parsed.data.status === "redirect") {
        window.location.assign(parsed.data.checkoutUrl);
        return;
      }

      setFeedback({ kind: "success", message: parsed.data.message });
    } catch {
      setFeedback({
        kind: "error",
        message: "Impossible de démarrer votre achat. Réessayez dans un instant.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  const selectedFormat = selectedBook ? productFormatLabel(selectedBook) : null;

  return (
    <>
      {modalProductId && modalTriggerBook && (
        <>
          <button
            className="button button-primary product-detail-action checkout-primary-action product-detail-checkout-action"
            type="button"
            aria-haspopup="dialog"
            disabled={!canStartCheckout(modalTriggerBook)}
            onClick={() => openBook(modalTriggerBook, true)}
          >
            <span className="checkout-action-label">Commander maintenant</span>
            <span className="checkout-action-arrow" aria-hidden="true">↗</span>
          </button>
          {!canStartCheckout(modalTriggerBook) && (
            <p className="availability-note" role="status">
              {unavailableReason(modalTriggerBook)}
            </p>
          )}
        </>
      )}
      {!modalProductId && (
        <>
          <div className="catalog-controls">
            {categories.length > 0 && (
              <div className="category-filters" role="group" aria-label="Filtrer par catégorie">
                <button
                  className={`category-filter${selectedCategory === "all" ? " is-active" : ""}`}
                  type="button"
                  aria-pressed={selectedCategory === "all"}
                  onClick={() => setSelectedCategory("all")}
                >
                  Toutes les ressources
                </button>
                {categories.map((category) => (
                  <button
                    className={`category-filter${selectedCategory === category.value ? " is-active" : ""}`}
                    key={category.value}
                    type="button"
                    aria-pressed={selectedCategory === category.value}
                    onClick={() => setSelectedCategory(category.value)}
                  >
                    {category.label}
                  </button>
                ))}
              </div>
            )}
            <div className="catalog-tools">
              <label className="search-box">
                <span className="sr-only">Rechercher une ressource</span>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="10.8" cy="10.8" r="6.8" />
                  <path d="m16 16 4.5 4.5" />
                </svg>
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.currentTarget.value)}
                  placeholder="Rechercher une ressource…"
                  autoComplete="off"
                />
              </label>
              <p className="catalog-count" aria-live="polite">
                {catalogError
                  ? "Catalogue indisponible"
                  : `${visibleBooks.length} ressource${visibleBooks.length === 1 ? "" : "s"}`}
              </p>
            </div>
          </div>

          {catalogError ? (
            <div className="catalog-message catalog-error" role="status">
              <span className="message-symbol" aria-hidden="true">!</span>
              <div>
                <h3>La librairie est momentanément indisponible.</h3>
                <p>{catalogError}</p>
              </div>
            </div>
          ) : visibleBooks.length > 0 ? (
            <div className="book-grid">
              {visibleBooks.map((book) => (
                <BookCard key={book.id} book={book} onOpen={openBook} />
              ))}
            </div>
          ) : books.length > 0 ? (
            <div className="catalog-message">
              <span className="message-symbol" aria-hidden="true">⌕</span>
              <div>
                <h3>Aucun livre ne correspond à cette recherche.</h3>
                <p>Essayez un autre terme ou une autre catégorie.</p>
              </div>
            </div>
          ) : nextCursor ? (
            <div className="catalog-message">
              <span className="message-symbol" aria-hidden="true">📚</span>
              <div>
                <h3>Les livres suivants sont en chemin.</h3>
                <p>Parcourez la page suivante de la librairie.</p>
              </div>
            </div>
          ) : (
            <div className="catalog-message">
              <span className="message-symbol" aria-hidden="true">📚</span>
              <div>
                <h3>Le catalogue est en préparation.</h3>
                <p>Les livres publiés apparaîtront ici dès qu’ils seront disponibles.</p>
              </div>
            </div>
          )}

          {loadError && (
            <p className="form-feedback error catalog-load-error" role="alert">
              {loadError}
            </p>
          )}

          {nextCursor && !catalogError && (
            <div className="load-more-wrap">
              <button
                className="button button-secondary"
                type="button"
                onClick={loadMore}
                disabled={isLoadingMore}
              >
                {isLoadingMore
                  ? "Chargement…"
                  : loadError
                    ? "Réessayer"
                    : "Voir les ressources suivantes"}
              </button>
            </div>
          )}
        </>
      )}

      <dialog
        ref={dialogRef}
        className="book-dialog"
        aria-labelledby="book-dialog-title"
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            closeDialog();
          }
        }}
        onCancel={(event) => {
          event.preventDefault();
          closeDialog();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            closeDialog();
          }
        }}
      >
        {selectedBook && (
          <div className="dialog-content" ref={dialogContentRef}>
            <div className="dialog-close-row">
              <button
                className="dialog-close"
                type="button"
                onClick={closeDialog}
                aria-label="Fermer la fenêtre"
              >
                <span aria-hidden="true">×</span>
              </button>
            </div>
            <div className="dialog-book">
              <div className="dialog-cover">
                {selectedBook.pictures.cover ?? selectedBook.pictures.thumbnail ? (
                  <img
                    src={
                      selectedBook.pictures.cover ??
                      selectedBook.pictures.thumbnail ??
                      ""
                    }
                    alt={`Couverture de ${publicBookName(selectedBook.name)}`}
                    width="480"
                    height="600"
                  />
                ) : (
                  <span className="cover-missing">
                    <span className="cover-missing-mark" aria-hidden="true">PGD</span>
                    Couverture indisponible
                  </span>
                )}
              </div>
              <div className="dialog-details">
                <div className="dialog-product-meta">
                  <p className="product-category">
                    {checkoutView
                      ? "Finaliser votre achat"
                      : publicCategoryLabel(
                          selectedBook.category.value,
                          selectedBook.category.label,
                        )}
                  </p>
                  {!checkoutView && selectedFormat && (
                    <span className="product-format">{selectedFormat}</span>
                  )}
                </div>
                <h2 id="book-dialog-title" className="font-display">
                  {checkoutView ? "Vos coordonnées" : publicBookName(selectedBook.name)}
                </h2>

                {!checkoutView ? (
                  <>
                    <ProductDescription description={selectedBook.description} />
                    <ProductSignals book={selectedBook} />
                    <div
                      className="dialog-purchase-block"
                      ref={purchaseBlockRef}
                    >
                      <div className="dialog-price">
                        <ProductPricing
                          book={selectedBook}
                          showDiscount
                          showDeadline
                        />
                      </div>
                      {canStartCheckout(selectedBook) ? (
                        <button
                          className="button button-primary dialog-action checkout-primary-action"
                          type="button"
                          onClick={beginCheckout}
                        >
                          <span className="checkout-action-label">
                            Continuer vers l’achat
                          </span>
                          <span
                            className="checkout-action-arrow"
                            aria-hidden="true"
                          >
                            ↗
                          </span>
                        </button>
                      ) : (
                        <p className="availability-note" role="status">
                          {unavailableReason(selectedBook)}
                        </p>
                      )}
                    </div>
                    <a
                      className="whatsapp-product-link"
                      href={createWhatsAppUrl(
                        `Bonjour, j’ai une question au sujet de la ressource : ${publicBookName(selectedBook.name)}.`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <svg viewBox="0 0 32 32" aria-hidden="true">
                        <path d="M16 3.1A12.7 12.7 0 0 0 5.05 22.25L3.2 28.9l6.8-1.78A12.8 12.8 0 1 0 16 3.1Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                        <path d="M12.15 10.1c-.26-.58-.53-.59-.78-.6h-.67c-.23 0-.61.09-.93.44-.32.35-1.22 1.19-1.22 2.9s1.25 3.36 1.42 3.59c.18.23 2.42 3.88 5.98 5.28 2.96 1.16 3.56.93 4.2.87.64-.06 2.07-.84 2.36-1.65.29-.81.29-1.51.2-1.66-.09-.14-.32-.23-.67-.4-.35-.17-2.07-1.02-2.39-1.13-.32-.12-.55-.17-.78.17-.23.35-.9 1.13-1.1 1.36-.2.23-.4.26-.75.09-.35-.17-1.48-.55-2.82-1.75-1.04-.93-1.74-2.08-1.94-2.43-.2-.35-.02-.53.15-.7.15-.15.35-.4.52-.61.17-.2.23-.35.35-.58.12-.23.06-.43-.03-.6-.09-.17-.78-1.9-1.1-2.59Z" fill="currentColor" />
                      </svg>
                      Une question avant l’achat ? Contactez-nous sur WhatsApp
                    </a>
                    <p className="checkout-note">
                      Le paiement et l’accès au livre sont pris en charge après votre achat.
                    </p>
                  </>
                ) : (
                  <form className="checkout-form" onSubmit={submitCheckout}>
                    <p className="form-intro">
                      Ces informations sont utilisées pour préparer votre achat
                      sur une page de paiement sécurisée.
                    </p>
                    <label>
                      Adresse e-mail
                      <input
                        type="email"
                        name="email"
                        autoComplete="email"
                        maxLength={255}
                        required
                      />
                    </label>
                    <div className="form-row">
                      <label>
                        Prénom
                        <input
                          type="text"
                          name="firstName"
                          autoComplete="given-name"
                          maxLength={50}
                          required
                        />
                      </label>
                      <label>
                        Nom
                        <input
                          type="text"
                          name="lastName"
                          autoComplete="family-name"
                          maxLength={50}
                          required
                        />
                      </label>
                    </div>
                    <div className="form-row phone-row">
                      <label>
                        Téléphone
                        <input
                          type="tel"
                          name="phoneNumber"
                          inputMode="numeric"
                          autoComplete="tel-national"
                          pattern="[0-9]+"
                          required
                        />
                      </label>
                      <label>
                        Code pays
                        <input
                          type="text"
                          name="phoneCountryCode"
                          autoComplete="country"
                          pattern="[A-Za-z]{2}"
                          maxLength={2}
                          placeholder="CI"
                          aria-describedby="country-code-help"
                          required
                        />
                      </label>
                    </div>
                    <p className="field-help" id="country-code-help">
                      Code ISO à deux lettres, par exemple CI ou SN.
                    </p>
                    {feedback && (
                      <p
                        className={`form-feedback ${feedback.kind}`}
                        role={feedback.kind === "error" ? "alert" : "status"}
                        aria-live="polite"
                      >
                        {feedback.message}
                      </p>
                    )}
                    <button
                      className="button button-primary dialog-action checkout-primary-action"
                      type="submit"
                      disabled={isSubmitting}
                    >
                      <span className="checkout-action-label">
                        {isSubmitting
                          ? "Préparation du paiement…"
                          : "Continuer vers le paiement"}
                      </span>
                      {!isSubmitting && (
                        <span className="checkout-action-arrow" aria-hidden="true">
                          ↗
                        </span>
                      )}
                    </button>
                    <button
                      className="back-link"
                      type="button"
                      onClick={() => {
                        setCheckoutView(false);
                        setFeedback(null);
                      }}
                    >
                      Retour aux détails du livre
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}
        {selectedBook && !checkoutView && canStartCheckout(selectedBook) && (
          <div
            className={`dialog-purchase-bar${stickyPurchaseVisible ? " is-visible" : ""}${stickyPurchaseHasAppeared ? " has-appeared" : ""}`}
            aria-hidden={!stickyPurchaseVisible}
            role="group"
            aria-label={`Achat de ${publicBookName(selectedBook.name)}`}
          >
            <div className="dialog-purchase-bar-price">
              <ProductPricing book={selectedBook} showDiscount />
            </div>
            <button
              className="button button-primary dialog-purchase-bar-action checkout-primary-action"
              type="button"
              onClick={beginCheckout}
              tabIndex={stickyPurchaseVisible ? 0 : -1}
            >
              <span className="checkout-action-label">
                Continuer vers l’achat
              </span>
              <span className="checkout-action-arrow" aria-hidden="true">
                ↗
              </span>
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}
