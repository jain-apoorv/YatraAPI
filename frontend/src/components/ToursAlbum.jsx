import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import TourCard from "./TourCard";
import styles from "./TourAlbum.module.css";
import { fetchTours } from "../store/slices/tourSlice";

const ToursAlbum = () => {
  const dispatch = useDispatch();
  const { tours, loading, error } = useSelector((state) => state.tour);
  const [filters, setFilters] = useState({
    difficulty: "",
    priceMin: 0,
    priceMax: Infinity,
    daysMin: 0,
    daysMax: Infinity,
    name: "",
    startDate: "",
    maxGroupSize: 0,
  });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    window.matchMedia("(max-width: 767.98px)").matches
  );
  const filterTriggerRef = useRef(null);
  const filterDialogRef = useRef(null);
  const closeButtonRef = useRef(null);

  useEffect(() => {
    dispatch(fetchTours());
  }, [dispatch]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 767.98px)");
    const updateViewport = (event) => {
      setIsMobile(event.matches);
      if (!event.matches) setFiltersOpen(false);
    };

    setIsMobile(mediaQuery.matches);
    mediaQuery.addEventListener("change", updateViewport);
    return () => mediaQuery.removeEventListener("change", updateViewport);
  }, []);

  useEffect(() => {
    if (!filtersOpen || !isMobile) return undefined;

    const trigger = filterTriggerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setFiltersOpen(false);
      }
      if (event.key === "Tab") {
        const focusable = filterDialogRef.current?.querySelectorAll(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex="0"]'
        );
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      trigger?.focus();
    };
  }, [filtersOpen, isMobile]);

  const filteredTours = tours.filter((tour) => {
    return (
      (filters.difficulty ? tour.difficulty === filters.difficulty : true) &&
      tour.price >= filters.priceMin &&
      tour.price <= filters.priceMax &&
      tour.duration >= filters.daysMin &&
      tour.duration <= filters.daysMax &&
      (filters.name
        ? tour.name.toLowerCase().includes(filters.name.toLowerCase())
        : true) &&
      (filters.startDate
        ? new Date(tour.startDates[0]) >= new Date(filters.startDate)
        : true) &&
      (filters.maxGroupSize ? tour.maxGroupSize <= filters.maxGroupSize : true)
    );
  });

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({
      ...prev,
      [name]:
        name.endsWith("Max") || name.endsWith("Min")
          ? value === ""
            ? name.endsWith("Max")
              ? Infinity
              : 0
            : Number(value)
          : value,
    }));
  };

  const handleResetFilters = () => {
    setFilters({
      difficulty: "",
      priceMin: 0,
      priceMax: Infinity,
      daysMin: 0,
      daysMax: Infinity,
      name: "",
      startDate: "",
      maxGroupSize: 0,
    });
  };

  const clearFilter = (key) => {
    setFilters((previous) => {
      if (key === "priceRange") {
        return { ...previous, priceMin: 0, priceMax: Infinity };
      }
      if (key === "durationRange") {
        return { ...previous, daysMin: 0, daysMax: Infinity };
      }
      return {
        ...previous,
        [key]: key === "maxGroupSize" ? 0 : "",
      };
    });
  };

  const activeFilters = [];
  if (filters.name) {
    activeFilters.push({ key: "name", label: `Search: ${filters.name}` });
  }
  if (filters.difficulty) {
    activeFilters.push({
      key: "difficulty",
      label: `Difficulty: ${filters.difficulty}`,
    });
  }
  if (filters.priceMin > 0 || Number.isFinite(filters.priceMax)) {
    const priceLabel = Number.isFinite(filters.priceMax)
      ? `$${filters.priceMin}–$${filters.priceMax}`
      : `From $${filters.priceMin}`;
    activeFilters.push({ key: "priceRange", label: `Price: ${priceLabel}` });
  }
  if (filters.daysMin > 0 || Number.isFinite(filters.daysMax)) {
    const durationLabel = Number.isFinite(filters.daysMax)
      ? `${filters.daysMin}–${filters.daysMax} days`
      : `From ${filters.daysMin} days`;
    activeFilters.push({
      key: "durationRange",
      label: `Duration: ${durationLabel}`,
    });
  }
  if (filters.startDate) {
    activeFilters.push({ key: "startDate", label: `After: ${filters.startDate}` });
  }
  if (filters.maxGroupSize > 0) {
    activeFilters.push({
      key: "maxGroupSize",
      label: `Group size: up to ${filters.maxGroupSize}`,
    });
  }

  return (
    <main className={styles.tourPage}>
      <div className={styles.layout}>
          {filtersOpen && isMobile && (
            <button
              type="button"
              className={styles.backdrop}
              aria-label="Close tour filters"
              onClick={() => setFiltersOpen(false)}
            />
          )}
          <aside
            id="tour-filter-panel"
            ref={filterDialogRef}
            className={`${styles.sidebar} ${filtersOpen ? styles.sidebarOpen : ""}`}
            aria-label="Filter tours"
            aria-labelledby="tour-filter-heading"
            aria-modal={filtersOpen && isMobile ? "true" : undefined}
            role={filtersOpen && isMobile ? "dialog" : "region"}
            aria-hidden={isMobile && !filtersOpen}
            tabIndex={filtersOpen && isMobile ? -1 : undefined}
          >
            <div className={styles.sidebarHeading}>
              <div className={styles.sidebarActions}>
                <button
                  ref={closeButtonRef}
                  type="button"
                  className={styles.closeButton}
                  aria-label="Close filters"
                  onClick={() => setFiltersOpen(false)}
                >
                  <span aria-hidden="true">×</span>
                </button>
              </div>
            </div>
            <div className={styles.filterControls}>
              <div className={styles.filterGroup}>
                <label className="form-label" htmlFor="tourSearch">Search</label>
                <input type="search" className="form-control" placeholder="Search by name" id="tourSearch" name="name" value={filters.name} onChange={handleFilterChange} />
              </div>
              <div className={styles.filterGroup}>
                <label className="form-label" htmlFor="difficulty">Difficulty</label>
                <select id="difficulty" className="form-select" name="difficulty" value={filters.difficulty} onChange={handleFilterChange}>
                  <option value="">All difficulties</option>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
              <div className={styles.filterGroup}>
                <label className="form-label" htmlFor="priceMin">Price range</label>
                <div className={styles.rangeInputs}>
                <input
                  id="priceMin"
                  type="number"
                  min="0"
                  className="form-control"
                  placeholder="Min"
                  aria-label="Minimum price"
                  name="priceMin"
                  value={filters.priceMin}
                  onChange={handleFilterChange}
                />
                <input
                  type="number"
                  className="form-control"
                  placeholder="Max"
                  aria-label="Maximum price"
                  name="priceMax"
                  value={filters.priceMax === Infinity ? "" : filters.priceMax}
                  onChange={handleFilterChange}
                />
                </div>
              </div>
              <div className={styles.filterGroup}>
                <label className="form-label" htmlFor="daysMin">Duration (days)</label>
                <div className={styles.rangeInputs}>
                <input
                  id="daysMin"
                  type="number"
                  min="0"
                  className="form-control"
                  placeholder="Min"
                  aria-label="Minimum duration in days"
                  name="daysMin"
                  value={filters.daysMin}
                  onChange={handleFilterChange}
                />
                <input
                  type="number"
                  className="form-control"
                  placeholder="Max"
                  aria-label="Maximum duration in days"
                  name="daysMax"
                  value={filters.daysMax === Infinity ? "" : filters.daysMax}
                  onChange={handleFilterChange}
                />
                </div>
              </div>
              <div className={styles.filterGroup}>
                <label className="form-label" htmlFor="startDate">Start date after</label>
                <input
                id="startDate"
                type="date"
                className="form-control"
                name="startDate"
                value={filters.startDate}
                onChange={handleFilterChange}
                />
              </div>
              <div className={styles.filterGroup}>
                <label className="form-label" htmlFor="maxGroupSize">Maximum group size</label>
                <input
                id="maxGroupSize"
                type="number"
                className="form-control"
                name="maxGroupSize"
                value={filters.maxGroupSize}
                onChange={handleFilterChange}
                />
              </div>
              {activeFilters.length > 0 && (
                <button
                  type="button"
                  className={styles.resetButton}
                  onClick={handleResetFilters}
                >
                  Reset filters
                </button>
              )}
            </div>
            <div className={styles.sheetFooter}>
              <button
                type="button"
                className={`btn btn-primary ${styles.showResultsButton}`}
                onClick={() => setFiltersOpen(false)}
              >
                Show {filteredTours.length} tours
              </button>
            </div>
          </aside>
          <section className={styles.results}>
            <button
              ref={filterTriggerRef}
              type="button"
              className={styles.mobileFilterButton}
              aria-haspopup="dialog"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen(true)}
            >
              <span className={styles.filterButtonLabel}>
                <span aria-hidden="true">☷</span> Filters
              </span>
              {activeFilters.length > 0 && (
                <span className={styles.activeCount}>
                  {activeFilters.length}
                </span>
              )}
            </button>
            <div className={styles.resultsHeading}>
              <div>
                <span className={styles.eyebrow}>
                  Thoughtfully planned escapes
                </span>
                <h1>Explore our tours</h1>
              </div>
              <span className={styles.resultsSummary}>
                {filteredTours.length} trips to explore
              </span>
            </div>
            {activeFilters.length > 0 && (
              <div className={styles.activeFilters} aria-label="Active filters">
                {activeFilters.map((filter) => (
                  <button
                    type="button"
                    className={styles.filterChip}
                    key={filter.key}
                    onClick={() => clearFilter(filter.key)}
                    aria-label={`Remove ${filter.label} filter`}
                  >
                    {filter.label} <span aria-hidden="true">×</span>
                  </button>
                ))}
                <button
                  type="button"
                  className={styles.clearAllButton}
                  onClick={handleResetFilters}
                >
                  Clear all
                </button>
              </div>
            )}
              <div className="row" aria-live="polite">
                {loading ? (
                  <div className={`col-12 ${styles.statusCard}`} role="status">
                    <span className={styles.loadingMark} aria-hidden="true" />
                    <div>
                      <strong>Finding your next trip</strong>
                      <p>Loading tours and availability…</p>
                    </div>
                  </div>
                ) : error ? (
                  <div className={`col-12 ${styles.statusCard} ${styles.errorCard}`} role="alert">
                    <strong>We couldn’t load the tours</strong>
                    <p>{error}</p>
                    <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => dispatch(fetchTours())}>
                      Try again
                    </button>
                  </div>
                ) : filteredTours.length > 0 ? (
                  filteredTours.map((tour) => (
                    <TourCard key={tour._id} tour={tour} />
                  ))
                ) : (
                  <div className={`col-12 ${styles.statusCard}`}>
                    <strong>No tours match these filters</strong>
                    <p>Try changing your search or clear the filters to see all available trips.</p>
                    <button type="button" className="btn btn-outline-primary btn-sm" onClick={handleResetFilters}>
                      Clear filters
                    </button>
                  </div>
                )}
              </div>
          </section>
        </div>
    </main>
  );
};

export default ToursAlbum;
