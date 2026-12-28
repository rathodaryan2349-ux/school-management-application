import React, { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import apiClient from '../../api/client';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useLanguage } from '../../context/LanguageContext';
import BookTour3D from '../../components/BookTour3D';

export default function HomePage() {
  const { bundle } = useOutletContext() || {};
  const { t } = useLanguage();
  const [book, setBook] = useState(() => {
    try {
      const cached = sessionStorage.getItem('aia_tour_book_v1');
      return cached ? JSON.parse(cached) : { config: null, pages: [] };
    } catch {
      return { config: null, pages: [] };
    }
  });
  const [loading, setLoading] = useState(() => !book?.pages?.length);

  const schoolName = bundle?.school?.name || 'Aurelia International Academy';

  useDocumentTitle(
    `${schoolName} | Open the Book. Discover the School.`,
    'Every Page Tells Our Story. Every Turn Reveals Our School.'
  );

  useEffect(() => {
    let active = true;
    apiClient.get('/public/tour/book')
      .then((res) => {
        if (!active) return;
        const payload = res.data?.data || { config: null, pages: [] };
        setBook(payload);
        try {
          sessionStorage.setItem('aia_tour_book_v1', JSON.stringify(payload));
        } catch {
          // Ignore storage quota issues
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const isPublished = book?.config?.published !== false;

  return (
    <div>
      {loading ? (
        <section className="book-studio-stage d-flex align-items-center justify-content-center p-5">
          <div className="text-center">
            <div className="spinner-border text-primary mb-3" role="status" />
            <div className="fw-semibold text-navy">Preparing 3D School Photography Album...</div>
          </div>
        </section>
      ) : !isPublished ? (
        <section className="book-studio-stage d-flex align-items-center justify-content-center p-5">
          <div className="card-enterprise p-5 text-center" style={{ maxWidth: 560 }}>
            <h1 className="h3 fw-bold text-navy mb-2">{schoolName}</h1>
            <p className="text-secondary mb-4">
              The interactive campus album is currently being updated with new photography.
            </p>
            <Link to="/admissions/apply" className="btn btn-royal rounded-pill px-4">
              {t.ctaApply}
            </Link>
          </div>
        </section>
      ) : (
        <BookTour3D
          schoolName={schoolName}
          bookConfig={book.config}
          pages={book.pages || []}
        />
      )}
    </div>
  );
}
