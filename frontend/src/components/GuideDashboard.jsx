import { useEffect, useState, useCallback } from "react";
import { useSelector, useDispatch } from "react-redux";
import { apiURL, authHeaders, formatTenure, requestJson } from "../store/apiRequest";
import { refreshMe } from "../store/slices/authSlice";

const GuideDashboard = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const myId = user?._id || user?.id;

  const [activeTab, setActiveTab] = useState("open");
  const [tours, setTours] = useState([]);
  const [summary, setSummary] = useState({ avgRating: null, count: 0 });
  const [submittedReviews, setSubmittedReviews] = useState([]);
  const [passengersMap, setPassengersMap] = useState({});
  const [optOutReasons, setOptOutReasons] = useState({});
  const [evalForms, setEvalForms] = useState({});
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [toursRes, summaryRes, myReviewsRes] = await Promise.all([
        requestJson(`${apiURL}/tours`, { headers: authHeaders(false) }),
        requestJson(`${apiURL}/reviews/my-summary`, { headers: authHeaders(false) }),
        requestJson(`${apiURL}/reviews/my-submitted`, { headers: authHeaders(false) }),
      ]);
      setTours(toursRes?.data?.allTours || []);
      setSummary(summaryRes?.data?.summary || { avgRating: null, count: 0 });
      setSubmittedReviews(myReviewsRes?.data?.reviews || []);
    } catch (err) {
      setFeedback({ type: "danger", text: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    dispatch(refreshMe());
    loadData();
  }, [dispatch, loadData]);

  const isAssignedToTour = (tour) =>
    (tour.guides || []).some((g) => (g._id || g) === myId);

  const openTours = tours.filter(
    (t) => (t.status || "open") === "open" && !isAssignedToTour(t)
  );
  const myTours = tours.filter((t) => isAssignedToTour(t));
  const completedMyTours = myTours.filter((t) => t.status === "completed");

  const handleOptIn = async (tourId) => {
    try {
      await requestJson(`${apiURL}/tours/${tourId}/opt-in`, {
        method: "POST",
        headers: authHeaders(true),
      });
      setFeedback({ type: "success", text: "You opted in as a guide for this tour." });
      await loadData();
    } catch (err) {
      setFeedback({ type: "danger", text: err.message });
    }
  };

  const handleOptOutRequest = async (tourId) => {
    const reason = (optOutReasons[tourId] || "").trim();
    if (!reason) {
      setFeedback({ type: "warning", text: "Please enter a reason for your opt-out request." });
      return;
    }
    try {
      await requestJson(`${apiURL}/tours/${tourId}/opt-out-request`, {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify({ reason }),
      });
      setOptOutReasons((prev) => ({ ...prev, [tourId]: "" }));
      setFeedback({ type: "success", text: "Opt-out request sent to admin." });
      await loadData();
    } catch (err) {
      setFeedback({ type: "danger", text: err.message });
    }
  };

  const handleReviewTraineeReq = async (tourId, requestId, decision) => {
    try {
      await requestJson(`${apiURL}/tours/${tourId}/trainee-requests/${requestId}`, {
        method: "PATCH",
        headers: authHeaders(true),
        body: JSON.stringify({ decision }),
      });
      setFeedback({ type: "success", text: `Trainee request ${decision}.` });
      await loadData();
    } catch (err) {
      setFeedback({ type: "danger", text: err.message });
    }
  };

  const handleMarkCompleted = async (tourId) => {
    try {
      await requestJson(`${apiURL}/tours/${tourId}/complete`, {
        method: "PATCH",
        headers: authHeaders(true),
      });
      setFeedback({ type: "success", text: "Tour marked as completed." });
      await loadData();
    } catch (err) {
      setFeedback({ type: "danger", text: err.message });
    }
  };

  const handleLoadPassengers = async (tourId) => {
    try {
      const res = await requestJson(`${apiURL}/tours/${tourId}/passengers`, {
        headers: authHeaders(false),
      });
      setPassengersMap((prev) => ({ ...prev, [tourId]: res?.data?.bookings || [] }));
    } catch (err) {
      setFeedback({ type: "danger", text: err.message });
    }
  };

  const handleSubmitTraineeEval = async (tourId, traineeId) => {
    const key = `${tourId}_${traineeId}`;
    const form = evalForms[key] || { rating: 5, comment: "", recommendedForPromotion: true };
    try {
      await requestJson(`${apiURL}/reviews/trainee`, {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify({
          tourId,
          traineeId,
          rating: Number(form.rating),
          comment: form.comment || "",
          recommendedForPromotion: Boolean(form.recommendedForPromotion),
        }),
      });
      setFeedback({ type: "success", text: "Trainee evaluation submitted." });
      await loadData();
    } catch (err) {
      setFeedback({ type: "danger", text: err.message });
    }
  };

  const hasEvaluated = (tourId, traineeId) =>
    submittedReviews.some(
      (r) =>
        r.type === "trainee_evaluation" &&
        (r.tour?._id || r.tour) === tourId &&
        (r.targetUser?._id || r.targetUser) === traineeId
    );

  return (
    <div className="container py-4" style={{ maxWidth: "1100px" }}>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div>
          <h2 className="fw-bold mb-1">Guide Dashboard</h2>
          <div className="text-muted small">
            Guide Tenure: <strong>{formatTenure(user?.roleHistory, "guide")}</strong> | Internal
            Rating:{" "}
            <strong>
              {summary.avgRating ? `${summary.avgRating}/5 (${summary.count})` : "No ratings yet"}
            </strong>
          </div>
        </div>
        <button className="btn btn-outline-secondary btn-sm" onClick={loadData} disabled={loading}>
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {feedback.text && (
        <div className={`alert alert-${feedback.type} alert-dismissible`} role="alert">
          {feedback.text}
          <button
            type="button"
            className="btn-close"
            onClick={() => setFeedback({ type: "", text: "" })}
            aria-label="Close"
          ></button>
        </div>
      )}

      <ul className="nav nav-tabs mb-4">
        <li className="nav-item">
          <button
            className={`nav-link ${activeTab === "open" ? "active" : ""}`}
            onClick={() => setActiveTab("open")}
          >
            Open Tours ({openTours.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link ${activeTab === "assigned" ? "active" : ""}`}
            onClick={() => setActiveTab("assigned")}
          >
            My Assigned Tours ({myTours.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link ${activeTab === "evaluate" ? "active" : ""}`}
            onClick={() => setActiveTab("evaluate")}
          >
            Evaluate Trainees ({completedMyTours.length})
          </button>
        </li>
      </ul>

      {activeTab === "open" && (
        <div className="row g-3">
          {openTours.length === 0 ? (
            <p className="text-muted">No open tours available to opt in right now.</p>
          ) : (
            openTours.map((tour) => {
              const isFull = (tour.guides?.length || 0) >= (tour.maxGuides || 2);
              return (
                <div key={tour._id} className="col-md-6">
                  <div className="card shadow-sm h-100">
                    <div className="card-body d-flex flex-column justify-content-between">
                      <div>
                        <div className="d-flex justify-content-between align-items-start">
                          <h5 className="card-title">{tour.name}</h5>
                          {(tour.guides?.length || 0) === 0 && (
                            <span className="badge bg-warning text-dark">Needs Guide</span>
                          )}
                        </div>
                        <p className="text-muted small mb-2">{tour.summary}</p>
                        <div className="small mb-3">
                          Guides: {tour.guides?.length || 0}/{tour.maxGuides || 2} | Duration:{" "}
                          {tour.duration} days | Difficulty: {tour.difficulty}
                        </div>
                      </div>
                      <button
                        className="btn btn-success btn-sm"
                        disabled={isFull}
                        onClick={() => handleOptIn(tour._id)}
                      >
                        {isFull ? "Guide Slots Full" : "Opt In as Guide"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === "assigned" && (
        <div className="d-flex flex-column gap-3">
          {myTours.length === 0 ? (
            <p className="text-muted">You have not opted in to any tours yet.</p>
          ) : (
            myTours.map((tour) => {
              const pendingTrainees = (tour.traineeRequests || []).filter(
                (r) => r.status === "pending"
              );
              const myPendingOptOut = (tour.optOutRequests || []).find(
                (r) => (r.guide?._id || r.guide) === myId && r.status === "pending"
              );
              const bookings = passengersMap[tour._id];

              return (
                <div key={tour._id} className="card shadow-sm">
                  <div className="card-body">
                    <div className="d-flex justify-content-between align-items-start flex-wrap gap-2">
                      <div>
                        <h5 className="mb-1">{tour.name}</h5>
                        <span
                          className={`badge ${
                            tour.status === "completed" ? "bg-secondary" : "bg-success"
                          } me-2`}
                        >
                          {tour.status || "open"}
                        </span>
                        <small className="text-muted">
                          Trainees: {tour.trainees?.length || 0}/{tour.maxTrainees ?? 2}
                        </small>
                      </div>
                      <div className="d-flex gap-2">
                        <button
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => handleLoadPassengers(tour._id)}
                        >
                          View Passengers
                        </button>
                        {tour.status !== "completed" && (
                          <button
                            className="btn btn-sm btn-outline-dark"
                            onClick={() => handleMarkCompleted(tour._id)}
                          >
                            Mark Completed
                          </button>
                        )}
                      </div>
                    </div>

                    {pendingTrainees.length > 0 && (
                      <div className="mt-3 p-2 bg-light rounded">
                        <strong className="small d-block mb-2">
                          Incoming Trainee Shadow Requests:
                        </strong>
                        {pendingTrainees.map((req) => (
                          <div
                            key={req._id}
                            className="d-flex justify-content-between align-items-center mb-1"
                          >
                            <span className="small">
                              {req.trainee?.name} ({req.trainee?.email})
                              {req.note ? ` — "${req.note}"` : ""}
                            </span>
                            <div className="d-flex gap-1">
                              <button
                                className="btn btn-sm btn-success"
                                onClick={() =>
                                  handleReviewTraineeReq(tour._id, req._id, "approved")
                                }
                              >
                                Approve
                              </button>
                              <button
                                className="btn btn-sm btn-outline-danger"
                                onClick={() =>
                                  handleReviewTraineeReq(tour._id, req._id, "rejected")
                                }
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {tour.status !== "completed" && (
                      <div className="mt-3">
                        {myPendingOptOut ? (
                          <span className="badge bg-warning text-dark">
                            Opt-out request pending admin approval: "{myPendingOptOut.reason}"
                          </span>
                        ) : (
                          <div className="input-group input-group-sm" style={{ maxWidth: "520px" }}>
                            <input
                              type="text"
                              className="form-control"
                              placeholder="Reason to request opt-out..."
                              value={optOutReasons[tour._id] || ""}
                              onChange={(e) =>
                                setOptOutReasons((prev) => ({
                                  ...prev,
                                  [tour._id]: e.target.value,
                                }))
                              }
                            />
                            <button
                              className="btn btn-outline-danger"
                              onClick={() => handleOptOutRequest(tour._id)}
                            >
                              Request Opt-Out
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {bookings && (
                      <div className="mt-3 p-2 border rounded">
                        <strong className="small d-block mb-1">
                          Booked Passengers ({bookings.length} booking
                          {bookings.length === 1 ? "" : "s"}):
                        </strong>
                        {bookings.length === 0 ? (
                          <small className="text-muted">No bookings yet.</small>
                        ) : (
                          <ul className="mb-0 small">
                            {bookings.map((b) => (
                              <li key={b._id}>
                                <strong>{b.user?.name}</strong> ({new Date(b.startDate).toDateString()}
                                ): {b.passengers.map((p) => `${p.name} (${p.age})`).join(", ")}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === "evaluate" && (
        <div className="d-flex flex-column gap-3">
          {completedMyTours.length === 0 ? (
            <p className="text-muted">
              No completed tours yet. Mark a tour completed to evaluate shadowing trainees.
            </p>
          ) : (
            completedMyTours.map((tour) => (
              <div key={tour._id} className="card shadow-sm">
                <div className="card-body">
                  <h6 className="fw-bold">{tour.name}</h6>
                  {!tour.trainees?.length ? (
                    <p className="text-muted small mb-0">No trainees shadowed this tour.</p>
                  ) : (
                    tour.trainees.map((tr) => {
                      const trId = tr._id || tr;
                      const key = `${tour._id}_${trId}`;
                      const form = evalForms[key] || {
                        rating: 5,
                        comment: "",
                        recommendedForPromotion: true,
                      };
                      const alreadyDone = hasEvaluated(tour._id, trId);

                      return (
                        <div key={trId} className="border rounded p-2 mt-2">
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <strong>{tr.name || trId}</strong>
                            {alreadyDone && <span className="badge bg-success">Evaluated</span>}
                          </div>
                          {!alreadyDone && (
                            <div className="row g-2 align-items-center">
                              <div className="col-auto">
                                <select
                                  className="form-select form-select-sm"
                                  value={form.rating}
                                  onChange={(e) =>
                                    setEvalForms((prev) => ({
                                      ...prev,
                                      [key]: { ...form, rating: e.target.value },
                                    }))
                                  }
                                >
                                  {[5, 4, 3, 2, 1].map((n) => (
                                    <option key={n} value={n}>
                                      {n} / 5
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div className="col">
                                <input
                                  type="text"
                                  className="form-control form-control-sm"
                                  placeholder="Readiness feedback for admin..."
                                  value={form.comment}
                                  onChange={(e) =>
                                    setEvalForms((prev) => ({
                                      ...prev,
                                      [key]: { ...form, comment: e.target.value },
                                    }))
                                  }
                                />
                              </div>
                              <div className="col-auto form-check ms-2">
                                <input
                                  type="checkbox"
                                  className="form-check-input"
                                  id={`rec_${key}`}
                                  checked={form.recommendedForPromotion}
                                  onChange={(e) =>
                                    setEvalForms((prev) => ({
                                      ...prev,
                                      [key]: {
                                        ...form,
                                        recommendedForPromotion: e.target.checked,
                                      },
                                    }))
                                  }
                                />
                                <label className="form-check-label small" htmlFor={`rec_${key}`}>
                                  Recommend for Guide
                                </label>
                              </div>
                              <div className="col-auto">
                                <button
                                  className="btn btn-sm btn-primary"
                                  onClick={() => handleSubmitTraineeEval(tour._id, trId)}
                                >
                                  Submit
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default GuideDashboard;
