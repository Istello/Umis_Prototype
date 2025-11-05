// ======= API URLs (replace with your own) =======
const BASE_URL = "https://690a21a91a446bb9cc217c93.mockapi.io/umis/api";
const STUDENT_API = `${BASE_URL}/Students`;
const COURSE_API = `${BASE_URL}/Admin`;

// -------------------- UI Switching --------------------
function showStudentLogin() {
  document.getElementById("studentSignup").classList.add("hidden");
  document.getElementById("studentLogin").classList.remove("hidden");
  //document.getElementById("adminForm").classList.add("hidden");
}

function showStudentSignup() {
  document.getElementById("studentSignup").classList.remove("hidden");
  document.getElementById("studentLogin").classList.add("hidden");
  //document.getElementById("adminForm").classList.add("hidden");
}

function showAdminLogin() {
  document.getElementById("studentSignup").classList.add("hidden");
  document.getElementById("studentLogin").classList.add("hidden");
  //document.getElementById("adminForm").classList.remove("hidden");
}

// -------------------- ADMIN (LocalStorage) --------------------
if (!localStorage.getItem("admin")) {
  const defaultAdmin = { username: "admin", password: "admin123" };
  localStorage.setItem("admin", JSON.stringify(defaultAdmin));
}

function loginAdmin() {
  const username = document.getElementById("adminUser").value.trim();
  const password = document.getElementById("adminPass").value.trim();

  const storedAdmin = JSON.parse(localStorage.getItem("admin"));
  if (storedAdmin.username === username && storedAdmin.password === password) {
    localStorage.setItem("activeAdmin", username);
    window.location.href = "admin.html";
  } else {
    alert("Invalid admin credentials!");
  }
}

// -------------------- ADMIN DASHBOARD --------------------
async function addCourse() {
  const name = document.getElementById("courseName").value.trim();
  const code = document.getElementById("courseCode").value.trim();

  if (!name || !code) return alert("Enter all course details!");

  const res = await fetch(COURSE_API);
  const courses = await res.json();

  if (Array.isArray(courses) && courses.find(c => c.code === code)) {
    return alert("Course code already exists!");
  }

  await fetch(COURSE_API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, code }),
  });

  alert("Course added successfully!");
  loadAdminDashboard();
}

async function loadAdminDashboard() {
  if (!localStorage.getItem("activeAdmin")) {
    window.location.href = "index.html";
    return;
  }

  await loadCourses();
  await loadStudents();
  await loadPendingApprovals();
}

async function loadCourses() {
  const div = document.getElementById("courseList");
  div.innerHTML = "";
  const res = await fetch(COURSE_API);
  const courses = await res.json();

  if (!Array.isArray(courses)) return;

  courses.forEach(c => {
    const card = document.createElement("div");
    card.classList.add("course-card");
    card.textContent = `${c.code} - ${c.name}`;
    div.appendChild(card);
  });
}

async function loadStudents() {
  const div = document.getElementById("studentList");
  div.innerHTML = "";
  const res = await fetch(STUDENT_API);
  const students = await res.json();

  if (!Array.isArray(students)) return;

  students.forEach(stu => {
    const card = document.createElement("div");
    card.classList.add("student-card");
    card.innerHTML = `
      <strong>${stu.name}</strong> (${stu.username})<br>
      Year: ${stu.year || "Not assigned"} | Class: ${stu.class || "Not assigned"}<br>
      <select id="year-${stu.id}">
        <option value="">Select Year</option>
        <option>Year 1</option><option>Year 2</option><option>Year 3</option><option>Year 4</option>
      </select>
      <select id="class-${stu.id}">
        <option value="">Select Class</option>
        <option>A</option><option>B</option><option>C</option>
      </select>
      <button onclick="assign('${stu.id}')">Assign</button>
    `;
    div.appendChild(card);
  });
}

async function assign(id) {
  const year = document.getElementById(`year-${id}`).value;
  const cls = document.getElementById(`class-${id}`).value;
  if (!year || !cls) return alert("Select year and class!");

  await fetch(`${STUDENT_API}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ year, class: cls }),
  });

  alert("Student updated successfully!");
  loadStudents();
}

// ---- Course Approval ----
async function loadPendingApprovals() {
  const container = document.getElementById("pendingApprovals");
  container.innerHTML = "<h2>Pending Course Approvals</h2>";

  const res = await fetch(STUDENT_API);
  const students = await res.json();

  if (!Array.isArray(students)) return;

  let hasPending = false;
  students.forEach(stu => {
    if (Array.isArray(stu.pendingCourses) && stu.pendingCourses.length > 0) {
      hasPending = true;
      const card = document.createElement("div");
      card.classList.add("student-card");
      card.innerHTML = `
        <strong>${stu.name}</strong> (${stu.username})<br>
        Selected Courses:<ul>${stu.pendingCourses.map(c => `<li>${c}</li>`).join("")}</ul>
        <button onclick="approveCourses('${stu.id}')">Approve</button>
      `;
      container.appendChild(card);
    }
  });

  if (!hasPending) container.innerHTML += "<p>No pending course approvals.</p>";
}

async function approveCourses(id) {
  const res = await fetch(`${STUDENT_API}/${id}`);
  const stu = await res.json();

  const approved = stu.approvedCourses || [];
  approved.push(...(stu.pendingCourses || []));
  stu.pendingCourses = [];

  await fetch(`${STUDENT_API}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ approvedCourses: approved, pendingCourses: [] }),
  });

  alert(`${stu.name}'s courses have been approved!`);
  loadPendingApprovals();
}

// -------------------- STUDENT --------------------
async function registerStudent() {
  const name = document.getElementById("stuName").value.trim();
  const username = document.getElementById("stuUsername").value.trim();
  const password = document.getElementById("stuPassword").value.trim();

  if (!name || !username || !password) return alert("Fill all fields!");

  const res = await fetch(STUDENT_API);
  const students = await res.json();

  const list = Array.isArray(students) ? students : [];

  if (list.find(s => s.username === username)) {
    return alert("Username already exists!");
  }

  await fetch(STUDENT_API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name,
      username,
      password,
      year: null,
      class: null,
      pendingCourses: [],
      approvedCourses: [],
    }),
  });

  alert("Student registered successfully!");
  showStudentLogin();
}

async function loginStudent() {
  const username = document.getElementById("loginStuUser").value.trim();
  const password = document.getElementById("loginStuPass").value.trim();

  const res = await fetch(STUDENT_API);
  const students = await res.json();

  const list = Array.isArray(students) ? students : [];
  const stu = list.find(s => s.username === username && s.password === password);

  if (!stu) return alert("Invalid credentials!");

  localStorage.setItem("activeStudent", stu.id);
  window.location.href = "student.html";
}

async function loadStudentDashboard() {
  const id = localStorage.getItem("activeStudent");
  if (!id) return (window.location.href = "index.html");

  const stuRes = await fetch(`${STUDENT_API}/${id}`);
  const stu = await stuRes.json();
  const courseRes = await fetch(COURSE_API);
  const courses = await courseRes.json();

  document.getElementById("stuNameDisplay").textContent = stu.name;
  document.getElementById("stuYear").textContent = stu.year || "N/A";
  document.getElementById("stuClass").textContent = stu.class || "N/A";

  const availDiv = document.getElementById("availableCourses");
  const regDiv = document.getElementById("registeredCourses");
  availDiv.innerHTML = "";
  regDiv.innerHTML = "";

  if (Array.isArray(courses)) {
    courses.forEach(c => {
      const card = document.createElement("div");
      card.classList.add("course-card");
      card.innerHTML = `
        ${c.code} - ${c.name}
        <button onclick="selectCourse('${stu.id}', '${c.code}')">Select</button>
      `;
      availDiv.appendChild(card);
    });
  }

  const approved = Array.isArray(stu.approvedCourses) ? stu.approvedCourses : [];
  if (approved.length === 0) {
    regDiv.innerHTML = "<p>No approved courses yet.</p>";
  } else {
    approved.forEach(code => {
      const c = courses.find(cc => cc.code === code);
      if (c) {
        const card = document.createElement("div");
        card.classList.add("course-card");
        card.textContent = `${c.code} - ${c.name}`;
        regDiv.appendChild(card);
      }
    });

    const printBtn = document.createElement("button");
    printBtn.textContent = "🖨️ Print / Download PDF";
    printBtn.onclick = printPDF;
    regDiv.appendChild(printBtn);
  }
}

async function selectCourse(id, code) {
  const res = await fetch(`${STUDENT_API}/${id}`);
  const stu = await res.json();

  if (!Array.isArray(stu.pendingCourses)) stu.pendingCourses = [];
  if (
    stu.pendingCourses.includes(code) ||
    (Array.isArray(stu.approvedCourses) && stu.approvedCourses.includes(code))
  ) {
    return alert("Already selected or approved!");
  }

  stu.pendingCourses.push(code);

  await fetch(`${STUDENT_API}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(stu),
  });

  alert("Course selected. Waiting for admin approval.");
}

function printPDF() {
  window.print();
}

// -------------------- Logout --------------------
function logout() {
  localStorage.removeItem("activeStudent");
  localStorage.removeItem("activeAdmin");
  window.location.href = "index.html";
}