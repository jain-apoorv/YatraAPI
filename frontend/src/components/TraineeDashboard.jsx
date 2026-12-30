import { useEffect, useState, useCallback } from "react";
import { useSelector, useDispatch } from "react-redux";
import { apiURL, authHeaders, formatTenure, requestJson } from "../store/apiRequest";
import { refreshMe } from "../store/slices/authSlice";

const TraineeDashboard = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const myId = user?._id || user?.id;

  const [tours, setTours] = useState([]);
  const [notes, setNotes] = useState({});
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const loadTours = useCallback(async () => {
    setLoading(true);
    try {
      const res = await requestJson(`${apiURL}/tours`, {
        headers: authHeaders(false),
      });
      setTours(res?.data?.allTours || []);
    } catch (err) {
      setFeedback({ type: "danger", text: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    dispatch(refreshMe());
    loadTours();
  }, [dispatch, loadTours]);

  const isAssigned = (tour) =>
    (tour.trainees || []).some((t) => (t._id || t) === myId);

  const getMyRequest = (tour) =>
    (tour.traineeRequests || []).find((r) => (r.trainee?._id || r.trainee) === myId);

  const handleApply = async (tourId) => {
    try {
      await requestJson(`${apiURL}/tours/${tourId}/trainee-apply`, {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify({ note: notes[tourId] || "" }),
      });
      setNotes((prev) => ({ ...prev, [tourId]: "" }));
      setFeedback({ type: "success", text: "Shadow application submitted to the tour guide." });
      await loadTours();
    } catch (err) {
      setFeedback({ type: "danger", text: err.message });
    }
  };

  const assignedTours = tours.filter((t) => isAssigned(t));
  const availableTours = tours.filter(
    (t) =>
      (t.status || "open") === "open" &&
      (t.guides?.length || 0) > 0 &&
      !isAssigned(t)
  );

  return (
    <div className="container py-4" style={{ maxWidth: "1100px" }}>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div>
          <h2 className="fw-bold mb-1">Trainee Dashboard</h2>
          <div className="text-muted small">
            Trainee Tenure: <strong>{formatTenure(user?.roleHistory, "trainee")}</strong> |
            Promotion to Guide is approved by Admin based on guide evaluations.
          </div>
        </div>
        <button className="btn btn-outline-secondary btn-sm" onClick={loadTours} disabled={loading}>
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

      <h5 className="mb-3">My Assigned Shadow Tours ({assignedTours.length})</h5>
      {assignedTours.length === 0 ? (
        <p className="text-muted mb-4">You are not assigned to any tours yet.</p>
      ) : (
        <div className="row g-3 mb-4">
          {assignedTours.map((tour) => (
            <div key={tour._id} className="col-md-6">
              <div className="card shadow-sm">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-start">
                    <h6 className="fw-bold mb-1">{tour.name}</h6>
                    <span
                      className={`badge ${
                        tour.status === "completed" ? "bg-secondary" : "bg-success"
                      }`}
                    >
                      {tour.status || "open"}
                    </span>
                  </div>
                  {tour.needsGuideAlert && (
                    <div className="alert alert-warning py-1 px-2 small mt-2 mb-2">
                      Guide reassignment in progress — tour cannot run until a new guide opts in.
                    </div>
                  )}
                  <small className="text-muted">
                    Assigned Guide(s):{" "}
                    {tour.guides?.length
                      ? tour.guides.map((g) => g.name || g).join(", ")
                      : "Pending reassignment"}
                  </small>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <h5 className="mb-3">Available Staffed Tours to Shadow ({availableTours.length})</h5>
      {availableTours.length === 0 ? (
        <p className="text-muted">
          No open tours with assigned guides available to shadow right now.
        </p>
      ) : (
        <div className="row g-3">
          {availableTours.map((tour) => {
            const myReq = getMyRequest(tour);
            const slotsFull = (tour.trainees?.length || 0) >= (tour.maxTrainees ?? 2);

            return (
              <div key={tour._id} className="col-md-6">
                <div className="card shadow-sm h-100">
                  <div className="card-body d-flex flex-column justify-content-between">
                    <div>
                      <h6 className="fw-bold">{tour.name}</h6>
                      <p className="text-muted small mb-2">{tour.summary}</p>
                      <div className="small mb-2">
                        <strong>Guides:</strong>{" "}
                        {tour.guides.map((g) => g.name || g).join(", ")}
                      </div>
                      <div className="small text-muted mb-3">
                        Trainee Slots: {tour.trainees?.length || 0}/{tour.maxTrainees ?? 2}
                      </div>
                    </div>

                    {myReq?.status === "pending" ? (
                      <span className="badge bg-warning text-dark align-self-start">
                        Application Pending Guide Approval
                      </span>
                    ) : myReq?.status === "rejected" ? (
                      <span className="badge bg-danger align-self-start">
                        Application Rejected
                      </span>
                    ) : (
                      <div className="input-group input-group-sm">
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Short note to guide (optional)"
                          value={notes[tour._id] || ""}
                          onChange={(e) =>
                            setNotes((prev) => ({ ...prev, [tour._id]: e.target.value }))
                          }
                        />
                        <button
                          className="btn btn-primary"
                          disabled={slotsFull}
                          onClick={() => handleApply(tour._id)}
                        >
                          {slotsFull ? "Full" : "Apply to Shadow"}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TraineeDashboard;
