
import { useEffect, useState } from "react";
import axios from "axios";
import "./App.css";

const API = "http://localhost:8000";

function App() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState(null);

  const [students, setStudents] = useState([]);
  const [myProfile, setMyProfile] = useState(null);

  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    age: "",
    course: "",
    is_active: true,
  });

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  useEffect(() => {
    if (token) {
      loadUser(token);
    }
  }, []);

  async function loadUser(currentToken) {
    try {
      setLoading(true);

      const response = await axios.get(`${API}/auth/me`, {
        headers: {
          Authorization: `Bearer ${currentToken}`,
        },
      });

      setUser(response.data);
      await loadDashboard(response.data.role, currentToken);
    } catch (error) {
      logout();
      setMessage("Session expired. Please login again.");
    } finally {
      setLoading(false);
    }
  }

  async function loadDashboard(role, currentToken = token) {
    const authHeaders = {
      Authorization: `Bearer ${currentToken}`,
    };

    try {
      if (role === "principal_admin" || role === "professor") {
        const response = await axios.get(`${API}/students/`, {
          headers: authHeaders,
        });
        setStudents(response.data);
      } else if (role === "student") {
        const response = await axios.get(`${API}/students/me`, {
          headers: authHeaders,
        });
        setMyProfile(response.data);
      }
    } catch (error) {
      setMessage(
        error.response?.data?.detail || "Unable to load dashboard."
      );
    }
  }

  async function login(event) {
    event.preventDefault();
    setMessage("");

    try {
      setLoading(true);

      const response = await axios.post(`${API}/auth/login`, {
        username,
        password,
      });

      const accessToken = response.data.access_token;

      localStorage.setItem("token", accessToken);
      setToken(accessToken);

      await loadUser(accessToken);
    } catch (error) {
      setMessage(
        error.response?.data?.detail || "Login failed."
      );
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem("token");
    setToken("");
    setUser(null);
    setStudents([]);
    setMyProfile(null);
    setUsername("");
    setPassword("");
    setMessage("");
  }

  function openAddForm() {
    setEditingStudent(null);
    setFormData({
      name: "",
      email: "",
      age: "",
      course: "",
      is_active: true,
    });
    setShowForm(true);
  }

  function openEditForm(student) {
    setEditingStudent(student);
    setFormData({
      name: student.name,
      email: student.email,
      age: student.age,
      course: student.course,
      is_active: student.is_active,
    });
    setShowForm(true);
  }

  function handleChange(event) {
    const { name, value, type, checked } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  async function saveStudent(event) {
    event.preventDefault();
    setMessage("");

    const payload = {
      ...formData,
      age: Number(formData.age),
    };

    try {
      if (editingStudent) {
        await axios.put(
          `${API}/students/${editingStudent.id}`,
          payload,
          { headers }
        );
        setMessage("Student updated successfully.");
      } else {
        await axios.post(`${API}/students/`, payload, {
          headers,
        });
        setMessage("Student added successfully.");
      }

      setShowForm(false);
      await loadDashboard(user.role);
    } catch (error) {
      setMessage(
        error.response?.data?.detail || "Unable to save student."
      );
    }
  }

  async function deleteStudent(studentId) {
    if (!window.confirm("Are you sure you want to delete this student?")) {
      return;
    }

    try {
      await axios.delete(`${API}/students/${studentId}`, {
        headers,
      });

      setMessage("Student deleted successfully.");
      await loadDashboard(user.role);
    } catch (error) {
      setMessage(
        error.response?.data?.detail || "Unable to delete student."
      );
    }
  }

  const filteredStudents = students.filter((student) => {
    const searchValue = search.toLowerCase();

    return (
      student.name.toLowerCase().includes(searchValue) ||
      student.email.toLowerCase().includes(searchValue) ||
      student.course.toLowerCase().includes(searchValue)
    );
  });

  if (loading && !user) {
    return <div className="loading">Loading EduTrack...</div>;
  }

  if (!user) {
    return (
      <div className="login-page">
        <form className="login-card" onSubmit={login}>
          <h1>EduTrack</h1>
          <p>Student Management System</p>

          <label>Username</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter username"
            required
          />

          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>

          {message && <p className="message">{message}</p>}
        </form>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <header className="topbar">
        <div>
          <h1>EduTrack</h1>
          <p>Student Management System</p>
        </div>

        <div className="user-info">
          <span>
            {user.username} ({user.role})
          </span>
          <button className="logout-button" onClick={logout}>
            Logout
          </button>
        </div>
      </header>

      <main className="dashboard-content">
        {message && <p className="message">{message}</p>}

        {user.role === "principal_admin" && (
          <>
            <h2>Admin Dashboard</h2>

            <div className="stats-card">
              <h3>Total Students</h3>
              <h1>{students.length}</h1>
            </div>

            <button onClick={openAddForm}>
              + Add Student
            </button>
          </>
        )}

        {user.role === "professor" && (
          <>
            <h2>Professor Dashboard</h2>

            <div className="stats-card">
              <h3>Total Students</h3>
              <h1>{students.length}</h1>
            </div>
          </>
        )}

        {user.role === "student" && (
          <>
            <h2>Student Dashboard</h2>

            {myProfile ? (
              <div className="profile-card">
                <h3>My Student Profile</h3>
                <p><strong>Name:</strong> {myProfile.name}</p>
                <p><strong>Email:</strong> {myProfile.email}</p>
                <p><strong>Age:</strong> {myProfile.age}</p>
                <p><strong>Course:</strong> {myProfile.course}</p>
                <p>
                  <strong>Status:</strong>{" "}
                  {myProfile.is_active ? "Active" : "Inactive"}
                </p>
                <p><strong>Student ID:</strong> {myProfile.id}</p>
              </div>
            ) : (
              <p>Student profile not found.</p>
            )}
          </>
        )}

        {(user.role === "principal_admin" ||
          user.role === "professor") && (
          <>
            <h3>Student Directory</h3>

            <input
              className="search-input"
              type="text"
              placeholder="Search by name, email or course..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Age</th>
                    <th>Course</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredStudents.map((student) => (
                    <tr key={student.id}>
                      <td>{student.id}</td>
                      <td>{student.name}</td>
                      <td>{student.email}</td>
                      <td>{student.age}</td>
                      <td>{student.course}</td>
                      <td>
                        {student.is_active ? "Active" : "Inactive"}
                      </td>
                      <td>
                        <button
                          className="edit-button"
                          onClick={() => openEditForm(student)}
                        >
                          Edit
                        </button>

                        {user.role === "principal_admin" && (
                          <button
                            className="delete-button"
                            onClick={() => deleteStudent(student.id)}
                          >
                            Delete
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}

                  {filteredStudents.length === 0 && (
                    <tr>
                      <td colSpan="7">No students found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {showForm && (
          <div className="modal">
            <form className="student-form" onSubmit={saveStudent}>
              <h2>
                {editingStudent ? "Edit Student" : "Add Student"}
              </h2>

              <label>Name</label>
              <input
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
              />

              <label>Email</label>
              <input
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                required
              />

              <label>Age</label>
              <input
                name="age"
                type="number"
                min="5"
                max="100"
                value={formData.age}
                onChange={handleChange}
                required
              />

              <label>Course</label>
              <input
                name="course"
                value={formData.course}
                onChange={handleChange}
                required
              />

              <label className="checkbox-label">
                <input
                  name="is_active"
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={handleChange}
                />
                Active Student
              </label>

              <div className="form-actions">
                <button type="submit">
                  Save
                </button>
                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
