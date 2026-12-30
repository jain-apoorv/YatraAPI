import { useEffect, useState, useCallback } from "react";
import { apiURL, authHeaders, formatTenure, requestJson } from "../store/apiRequest";

const initialTourForm = {
  name: "",
  duration: 5,
  maxGroupSize: 12,
  difficulty: "medium",
  price: 499,
  summary: "",
  description: "",
  imageCover: "",
  imagesText: "",
  startDatesText: "",
  maxGuides: 2,
  maxTrainees: 2,
  status: "open",
};

const initialOverrideForm = {
  email: "",
  role: "guide",
  reason: "",
};

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState("tours");
  const [staffFilter, setStaffFilter] = useState("all");
  const [showOverride, setShowOverride] = useState(false);
  const [overrideForm, setOverrideForm] = useState(initialOverrideForm);
  const [tours, setTours] = useState([]);
  const [staffUsers, setStaffUsers] = useState([]);
  const [applications, setApplications] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [tourForm, setTourForm] = useState(initialTourForm);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const showFeedback = (type, text) => {
    setFeedback({ type, text });
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [toursRes, staffRes, appsRes, reviewsRes] = await Promise.all([
        requestJson(`${apiURL}/tours`, { headers: authHeaders(false) }),
        requestJson(`${apiURL}/users?scope=staff`, { headers: authHeaders(false) }),
        requestJson(`${apiURL}/users/applications`, { headers: authHeaders(false) }),
        requestJson(`${apiURL}/reviews`, { headers: authHeaders(false) }),
      ]);
      setTours(toursRes?.data?.allTours || []);
      setStaffUsers(
        (staffRes?.data?.allUsers || []).filter((u) =>
          ["trainee", "guide", "lead-guide"].includes(u.role)
        )
      );
      setApplications(
        (appsRes?.data?.applications || []).filter((u) =>
          ["pending", "approved", "rejected"].includes(u.guideApplication?.status)
        )
      );
      setReviews(reviewsRes?.data?.reviews || []);
    } catch (err) {
      showFeedback("danger", err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleTourInput = (e) => {
    const { name, value } = e.target;
    setTourForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreateTour = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", text: "" });

    const startDates = tourForm.startDatesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((d) => new Date(d).toISOString());

    const images = tourForm.imagesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      await requestJson(`${apiURL}/tours`, {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify({
          name: tourForm.name.trim(),
          duration: Number(tourForm.duration),
          maxGroupSize: Number(tourForm.maxGroupSize),
          difficulty: tourForm.difficulty,
          price: Number(tourForm.price),
          summary: tourForm.summary.trim(),
          description: tourForm.description.trim(),
          imageCover: tourForm.imageCover.trim(),
          images,
          startDates,
          maxGuides: Number(tourForm.maxGuides),
          maxTrainees: Number(tourForm.maxTrainees),
          status: tourForm.status,
        }),
      });
      setTourForm(initialTourForm);
      showFeedback("success", "Tour uploaded successfully.");
      await loadData();
    } catch (err) {
      showFeedback("danger", err.message);
    }
  };

  const handleTourStatus = async (tourId, status) => {
    try {
      await requestJson(`${apiURL}/tours/${tourId}`, {
        method: "PATCH",
        headers: authHeaders(true),
        body: JSON.stringify({ status }),
      });
      showFeedback("success", `Tour status updated to ${status}.`);
      await loadData();
    } catch (err) {
      showFeedback("danger", err.message);
    }
  };

  const handleDeleteTour = async (tourId) => {
    try {
      await requestJson(`${apiURL}/tours/${tourId}`, {
        method: "DELETE",
        headers: authHeaders(false),
      });
      showFeedback("success", "Tour deleted.");
      await loadData();
    } catch (err) {
      showFeedback("danger", err.message);
    }
  };

  const handleReviewApplication = async (userId, decision) => {
    try {
      await requestJson(`${apiURL}/users/${userId}/review-application`, {
        method: "PATCH",
        headers: authHeaders(true),
        body: JSON.stringify({ decision }),
      });
      showFeedback("success", `Trainee application ${decision}.`);
      await loadData();
    } catch (err) {
      showFeedback("danger", err.message);
    }
  };

  const handleChangeRole = async (userId, role, reason) => {
    try {
      await requestJson(`${apiURL}/users/${userId}/role`, {
        method: "PATCH",
        headers: authHeaders(true),
        body: JSON.stringify({ role, reason }),
      });
      showFeedback("success", `User role updated to ${role}.`);
      await loadData();
    } catch (err) {
      showFeedback("danger", err.message);
    }
  };

  const handleOverrideSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await requestJson(`${apiURL}/users/override-role`, {
        method: "PATCH",
        headers: authHeaders(true),
        body: JSON.stringify(overrideForm),
      });
      setOverrideForm(initialOverrideForm);
      setShowOverride(false);
      showFeedback("success", res.message || "Admin role override applied.");
      await loadData();
    } catch (err) {
      showFeedback("danger", err.message);
    }
  };

  const handleReviewOptOut = async (tourId, requestId, decision) => {
    try {
      await requestJson(`${apiURL}/tours/${tourId}/opt-out-requests/${requestId}`, {
        method: "PATCH",
        headers: authHeaders(true),
        body: JSON.stringify({ decision }),
      });
      showFeedback("success", `Guide opt-out request ${decision}.`);
      await loadData();
    } catch (err) {
      showFeedback("danger", err.message);
    }
  };

  const pendingApplications = applications.filter(
    (u) => u.guideApplication?.status === "pending"
  );

  const pendingOptOuts = tours.flatMap((tour) =>
    (tour.optOutRequests || [])
      .filter((req) => req.status === "pending")
      .map((req) => ({ ...req, tourId: tour._id, tourName: tour.name }))
  );

  const filteredStaff = staffUsers.filter((u) => {
    if (staffFilter === "trainee") return u.role === "trainee";
    if (staffFilter === "guide") return u.role === "guide" || u.role === "lead-guide";
    return true;
  });

  return (
    <div className="container py-4" style={{ maxWidth: "1200px" }}>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="fw-bold mb-0">Admin Dashboard</h2>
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
            className={`nav-link ${activeTab === "tours" ? "active" : ""}`}
            onClick={() => setActiveTab("tours")}
          >
            Tours & Upload ({tours.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link ${activeTab === "applications" ? "active" : ""}`}
            onClick={() => setActiveTab("applications")}
          >
            Trainee Applications{" "}
            {pendingApplications.length > 0 && (
              <span className="badge bg-warning text-dark">{pendingApplications.length}</span>
            )}
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link ${activeTab === "optouts" ? "active" : ""}`}
            onClick={() => setActiveTab("optouts")}
          >
            Opt-Out Requests{" "}
            {pendingOptOuts.length > 0 && (
              <span className="badge bg-danger">{pendingOptOuts.length}</span>
            )}
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link ${activeTab === "staff" ? "active" : ""}`}
            onClick={() => setActiveTab("staff")}
          >
            Staff & Promotions ({staffUsers.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link ${activeTab === "reviews" ? "active" : ""}`}
            onClick={() => setActiveTab("reviews")}
          >
            Internal Reviews ({reviews.length})
          </button>
        </li>
      </ul>

      {activeTab === "tours" && (
        <div className="row g-4">
          <div className="col-lg-5">
            <div className="card shadow-sm">
              <div className="card-body">
                <h5 className="card-title mb-3">Upload New Tour</h5>
                <form onSubmit={handleCreateTour}>
                  <div className="mb-2">
                    <label className="form-label">Tour Name</label>
                    <input
                      className="form-control"
                      name="name"
                      value={tourForm.name}
                      onChange={handleTourInput}
                      required
                    />
                  </div>
                  <div className="row g-2 mb-2">
                    <div className="col-4">
                      <label className="form-label">Duration (days)</label>
                      <input
                        type="number"
                        className="form-control"
                        name="duration"
                        min={1}
                        value={tourForm.duration}
                        onChange={handleTourInput}
                        required
                      />
                    </div>
                    <div className="col-4">
                      <label className="form-label">Max Group</label>
                      <input
                        type="number"
                        className="form-control"
                        name="maxGroupSize"
                        min={1}
                        value={tourForm.maxGroupSize}
                        onChange={handleTourInput}
                        required
                      />
                    </div>
                    <div className="col-4">
                      <label className="form-label">Price</label>
                      <input
                        type="number"
                        className="form-control"
                        name="price"
                        min={1}
                        value={tourForm.price}
                        onChange={handleTourInput}
                        required
                      />
                    </div>
                  </div>
                  <div className="row g-2 mb-2">
                    <div className="col-4">
                      <label className="form-label">Difficulty</label>
                      <select
                        className="form-select"
                        name="difficulty"
                        value={tourForm.difficulty}
                        onChange={handleTourInput}
                      >
                        <option value="easy">Easy</option>
                        <option value="medium">Medium</option>
                        <option value="difficult">Difficult</option>
                      </select>
                    </div>
                    <div className="col-4">
                      <label className="form-label">Max Guides</label>
                      <input
                        type="number"
                        className="form-control"
                        name="maxGuides"
                        min={1}
                        value={tourForm.maxGuides}
                        onChange={handleTourInput}
                      />
                    </div>
                    <div className="col-4">
                      <label className="form-label">Max Trainees</label>
                      <input
                        type="number"
                        className="form-control"
                        name="maxTrainees"
                        min={0}
                        value={tourForm.maxTrainees}
                        onChange={handleTourInput}
                      />
                    </div>
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      name="status"
                      value={tourForm.status}
                      onChange={handleTourInput}
                    >
                      <option value="open">Open (Guides can opt in)</option>
                      <option value="draft">Draft (Admin only)</option>
                    </select>
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Summary</label>
                    <input
                      className="form-control"
                      name="summary"
                      value={tourForm.summary}
                      onChange={handleTourInput}
                      required
                    />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-control"
                      rows={2}
                      name="description"
                      value={tourForm.description}
                      onChange={handleTourInput}
                    />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Cover Image URL</label>
                    <input
                      type="url"
                      className="form-control"
                      name="imageCover"
                      placeholder="https://..."
                      value={tourForm.imageCover}
                      onChange={handleTourInput}
                      required
                    />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Gallery Image URLs (comma-separated)</label>
                    <input
                      className="form-control"
                      name="imagesText"
                      placeholder="https://..., https://..."
                      value={tourForm.imagesText}
                      onChange={handleTourInput}
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Start Dates (comma-separated YYYY-MM-DD)</label>
                    <input
                      className="form-control"
                      name="startDatesText"
                      placeholder="2027-02-15, 2027-03-20"
                      value={tourForm.startDatesText}
                      onChange={handleTourInput}
                      required
                    />
                  </div>
                  <button type="submit" className="btn btn-primary w-100">
                    Upload Tour
                  </button>
                </form>
              </div>
            </div>
          </div>

          <div className="col-lg-7">
            <h5 className="mb-3">All Tours</h5>
            {tours.length === 0 ? (
              <p className="text-muted">No tours found.</p>
            ) : (
              <div className="d-flex flex-column gap-3">
                {tours.map((tour) => (
                  <div key={tour._id} className="card shadow-sm">
                    <div className="card-body">
                      <div className="d-flex justify-content-between align-items-start">
                        <div>
                          <h6 className="mb-1 fw-bold">{tour.name}</h6>
                          <div className="d-flex flex-wrap gap-2 mb-2">
                            <span
                              className={`badge ${
                                tour.status === "completed"
                                  ? "bg-secondary"
                                  : tour.status === "draft"
                                  ? "bg-dark"
                                  : "bg-success"
                              }`}
                            >
                              {tour.status || "open"}
                            </span>
                            <span className="badge bg-info text-dark">
                              Guides: {tour.guides?.length || 0}/{tour.maxGuides || 2}
                            </span>
                            <span className="badge bg-light text-dark border">
                              Trainees: {tour.trainees?.length || 0}/{tour.maxTrainees ?? 2}
                            </span>
                            {tour.needsGuideAlert && (
                              <span className="badge bg-danger">Needs Guide Replacement</span>
                            )}
                            {(!tour.guides || tour.guides.length === 0) && tour.status === "open" && (
                              <span className="badge bg-warning text-dark">
                                Hidden from Users/Trainees (No Guide)
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="d-flex gap-1">
                          {tour.status === "draft" && (
                            <button
                              className="btn btn-sm btn-outline-success"
                              onClick={() => handleTourStatus(tour._id, "open")}
                            >
                              Publish
                            </button>
                          )}
                          {tour.status !== "completed" && (
                            <button
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => handleTourStatus(tour._id, "completed")}
                            >
                              Mark Completed
                            </button>
                          )}
                          <button
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDeleteTour(tour._id)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                      <small className="text-muted">
                        Guides:{" "}
                        {tour.guides?.length
                          ? tour.guides.map((g) => g.name || g).join(", ")
                          : "None yet"}
                      </small>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "applications" && (
        <div>
          <h5 className="mb-3">User to Trainee Applications</h5>
          {applications.length === 0 ? (
            <p className="text-muted">No trainee applications submitted yet.</p>
          ) : (
            <div className="d-flex flex-column gap-3">
              {applications.map((u) => (
                <div key={u._id} className="card shadow-sm">
                  <div className="card-body d-flex justify-content-between align-items-start flex-wrap gap-2">
                    <div>
                      <h6 className="mb-1">
                        {u.name} <small className="text-muted">({u.email})</small>
                      </h6>
                      <p className="mb-1">
                        <strong>Bio:</strong> {u.guideApplication?.bio}
                      </p>
                      <p className="mb-1">
                        <strong>Experience:</strong> {u.guideApplication?.experience}
                      </p>
                      <span
                        className={`badge ${
                          u.guideApplication?.status === "approved"
                            ? "bg-success"
                            : u.guideApplication?.status === "rejected"
                            ? "bg-danger"
                            : "bg-warning text-dark"
                        }`}
                      >
                        {u.guideApplication?.status}
                      </span>
                    </div>
                    {u.guideApplication?.status === "pending" && (
                      <div className="d-flex gap-2">
                        <button
                          className="btn btn-sm btn-success"
                          onClick={() => handleReviewApplication(u._id, "approved")}
                        >
                          Approve as Trainee
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleReviewApplication(u._id, "rejected")}
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "optouts" && (
        <div>
          <h5 className="mb-3">Pending Guide Opt-Out Requests</h5>
          {pendingOptOuts.length === 0 ? (
            <p className="text-muted">No pending opt-out requests.</p>
          ) : (
            <div className="d-flex flex-column gap-3">
              {pendingOptOuts.map((req) => (
                <div key={req._id} className="card shadow-sm">
                  <div className="card-body d-flex justify-content-between align-items-start flex-wrap gap-2">
                    <div>
                      <h6 className="mb-1">
                        {req.tourName} — Guide: {req.guide?.name || "Guide"}
                      </h6>
                      <p className="mb-1">
                        <strong>Reason:</strong> {req.reason}
                      </p>
                      <small className="text-muted">
                        Requested: {new Date(req.requestedAt).toLocaleString()}
                      </small>
                    </div>
                    <div className="d-flex gap-2">
                      <button
                        className="btn btn-sm btn-success"
                        onClick={() => handleReviewOptOut(req.tourId, req._id, "approved")}
                      >
                        Approve Opt-Out
                      </button>
                      <button
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => handleReviewOptOut(req.tourId, req._id, "rejected")}
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "staff" && (
        <div>
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
            <div className="btn-group btn-group-sm" role="group">
              <button
                className={`btn ${staffFilter === "all" ? "btn-dark" : "btn-outline-dark"}`}
                onClick={() => setStaffFilter("all")}
              >
                All Staff ({staffUsers.length})
              </button>
              <button
                className={`btn ${staffFilter === "trainee" ? "btn-dark" : "btn-outline-dark"}`}
                onClick={() => setStaffFilter("trainee")}
              >
                Trainees ({staffUsers.filter((u) => u.role === "trainee").length})
              </button>
              <button
                className={`btn ${staffFilter === "guide" ? "btn-dark" : "btn-outline-dark"}`}
                onClick={() => setStaffFilter("guide")}
              >
                Guides (
                {staffUsers.filter((u) => u.role === "guide" || u.role === "lead-guide").length})
              </button>
            </div>

            <button
              className="btn btn-sm btn-outline-warning text-dark"
              onClick={() => setShowOverride((prev) => !prev)}
            >
              {showOverride ? "Hide Role Override" : "Admin Role Override"}
            </button>
          </div>

          {showOverride && (
            <div className="card border-warning shadow-sm mb-4">
              <div className="card-body">
                <h6 className="fw-bold mb-1">Admin Role Override (By Email)</h6>
                <p className="text-muted small mb-3">
                  Use only for exceptions (e.g., direct-hiring an experienced external guide). Every
                  override requires a reason and is recorded in <code>roleHistory</code>.
                </p>
                <form onSubmit={handleOverrideSubmit} className="row g-2 align-items-end">
                  <div className="col-md-4">
                    <label className="form-label small mb-1">User Email</label>
                    <input
                      type="email"
                      className="form-control form-control-sm"
                      placeholder="user@example.com"
                      value={overrideForm.email}
                      onChange={(e) =>
                        setOverrideForm((prev) => ({ ...prev, email: e.target.value }))
                      }
                      required
                    />
                  </div>
                  <div className="col-md-2">
                    <label className="form-label small mb-1">Target Role</label>
                    <select
                      className="form-select form-select-sm"
                      value={overrideForm.role}
                      onChange={(e) =>
                        setOverrideForm((prev) => ({ ...prev, role: e.target.value }))
                      }
                    >
                      <option value="guide">Guide</option>
                      <option value="trainee">Trainee</option>
                      <option value="user">User</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small mb-1">Reason (Required)</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g. Experienced external guide hire"
                      value={overrideForm.reason}
                      onChange={(e) =>
                        setOverrideForm((prev) => ({ ...prev, reason: e.target.value }))
                      }
                      required
                    />
                  </div>
                  <div className="col-md-2">
                    <button type="submit" className="btn btn-sm btn-warning w-100 fw-semibold">
                      Apply Override
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {filteredStaff.length === 0 ? (
            <p className="text-muted">No trainees or guides found in this filter.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered align-middle">
                <thead className="table-light">
                  <tr>
                    <th>Name / Email</th>
                    <th>Role</th>
                    <th>Current Role Tenure</th>
                    <th>Internal Ratings / Evaluations</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStaff.map((u) => {
                    const guideStats = u.reviewSummary?.guide_rating;
                    const traineeStats = u.reviewSummary?.trainee_evaluation;
                    return (
                      <tr key={u._id}>
                        <td>
                          <div className="fw-semibold">{u.name}</div>
                          <small className="text-muted">{u.email}</small>
                        </td>
                        <td>
                          <span
                            className={`badge text-uppercase ${
                              u.role === "guide"
                                ? "bg-success"
                                : u.role === "trainee"
                                ? "bg-warning text-dark"
                                : "bg-secondary"
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td>{formatTenure(u.roleHistory)}</td>
                        <td>
                          {guideStats && (
                            <div>
                              Guide Rating: <strong>{guideStats.avgRating}/5</strong> (
                              {guideStats.count})
                            </div>
                          )}
                          {traineeStats && (
                            <div>
                              Trainee Eval: <strong>{traineeStats.avgRating}/5</strong> (
                              {traineeStats.count}, {traineeStats.recommendations} rec)
                            </div>
                          )}
                          {!guideStats && !traineeStats && <span className="text-muted">None</span>}
                        </td>
                        <td>
                          <div className="d-flex flex-wrap gap-1">
                            {u.role === "trainee" && (
                              <>
                                <button
                                  className="btn btn-sm btn-success"
                                  onClick={() =>
                                    handleChangeRole(
                                      u._id,
                                      "guide",
                                      "Promoted from trainee to guide by admin"
                                    )
                                  }
                                >
                                  Promote to Guide
                                </button>
                                <button
                                  className="btn btn-sm btn-outline-danger"
                                  onClick={() =>
                                    handleChangeRole(
                                      u._id,
                                      "user",
                                      "Trainee status revoked by admin"
                                    )
                                  }
                                >
                                  Revoke to User
                                </button>
                              </>
                            )}
                            {u.role === "guide" && (
                              <button
                                className="btn btn-sm btn-outline-danger"
                                onClick={() =>
                                  handleChangeRole(u._id, "user", "Guide status revoked by admin")
                                }
                              >
                                Revoke Guide
                              </button>
                            )}
                            {u.role === "lead-guide" && (
                              <button
                                className="btn btn-sm btn-outline-primary"
                                onClick={() =>
                                  handleChangeRole(
                                    u._id,
                                    "guide",
                                    "Migrated from legacy lead-guide to guide"
                                  )
                                }
                              >
                                Migrate to Guide
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === "reviews" && (
        <div>
          <h5 className="mb-3">Internal Ratings & Trainee Evaluations</h5>
          {reviews.length === 0 ? (
            <p className="text-muted">No internal reviews submitted yet.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered align-middle">
                <thead className="table-light">
                  <tr>
                    <th>Type</th>
                    <th>Tour</th>
                    <th>Target</th>
                    <th>Reviewer</th>
                    <th>Rating</th>
                    <th>Comment</th>
                  </tr>
                </thead>
                <tbody>
                  {reviews.map((r) => (
                    <tr key={r._id}>
                      <td>
                        <span
                          className={`badge ${
                            r.type === "guide_rating" ? "bg-primary" : "bg-info text-dark"
                          }`}
                        >
                          {r.type === "guide_rating" ? "Guide Rating" : "Trainee Eval"}
                        </span>
                      </td>
                      <td>{r.tour?.name || "—"}</td>
                      <td>{r.targetUser?.name || "—"}</td>
                      <td>
                        {r.reviewer?.name || "—"} ({r.reviewer?.role})
                      </td>
                      <td>
                        <strong>{r.rating}/5</strong>
                        {r.type === "trainee_evaluation" && r.recommendedForPromotion && (
                          <div className="badge bg-success ms-1">Rec. Promo</div>
                        )}
                      </td>
                      <td>{r.comment || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
