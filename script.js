"use strict";

const attendanceForm = document.getElementById("attendanceForm");
const studentNameInput = document.getElementById("studentName");
const registerNumberInput = document.getElementById("registerNumber");
const attendanceDateInput = document.getElementById("attendanceDate");
const attendanceTableBody = document.getElementById("attendanceTableBody");
const attendancePercentage = document.getElementById("attendancePercentage");
const generateReportButton = document.getElementById("generateReportButton");
const attendanceReport = document.getElementById("attendanceReport");

if (
  !attendanceForm ||
  !studentNameInput ||
  !registerNumberInput ||
  !attendanceDateInput ||
  !attendanceTableBody ||
  !attendancePercentage ||
  !generateReportButton ||
  !attendanceReport
) {
  throw new Error("The attendance page is missing one or more required elements.");
}

const students = new Map();
let reportHasBeenGenerated = false;

function getLocalDateString() {
  const now = new Date();
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
}

function showFormMessage(message, isError) {
  let messageElement = document.getElementById("attendanceFormMessage");

  if (!messageElement) {
    messageElement = document.createElement("p");
    messageElement.id = "attendanceFormMessage";
    messageElement.setAttribute("aria-live", "polite");
    attendanceForm.append(messageElement);
  }

  messageElement.textContent = message;
  messageElement.setAttribute("role", isError ? "alert" : "status");
}

function getAttendanceCounts() {
  let present = 0;
  let absent = 0;

  students.forEach((student) => {
    student.attendanceByDate.forEach((status) => {
      if (status === "Present") {
        present += 1;
      } else if (status === "Absent") {
        absent += 1;
      }
    });
  });

  return { present, absent, total: present + absent };
}

function getAttendancePercentage() {
  const counts = getAttendanceCounts();
  return counts.total === 0 ? 0 : (counts.present / counts.total) * 100;
}

function updateAttendancePercentage() {
  attendancePercentage.textContent = `${getAttendancePercentage().toFixed(1)}%`;
}

function appendReportLine(label, value) {
  const line = document.createElement("p");
  const labelElement = document.createElement("strong");
  labelElement.textContent = `${label}: `;
  line.append(labelElement, document.createTextNode(String(value)));
  attendanceReport.append(line);
}

function renderReport() {
  while (attendanceReport.firstChild) {
    attendanceReport.removeChild(attendanceReport.firstChild);
  }

  const counts = getAttendanceCounts();
  const percentage = counts.total === 0
    ? 0
    : (counts.present / counts.total) * 100;

  appendReportLine("Total students", students.size);
  appendReportLine("Present records", counts.present);
  appendReportLine("Absent records", counts.absent);
  appendReportLine("Attendance percentage", `${percentage.toFixed(1)}%`);
  reportHasBeenGenerated = true;
}

function createAttendanceButton(student, status) {
  const button = document.createElement("button");
  const isPresent = status === "Present";
  button.type = "button";
  button.className = isPresent
    ? "attendance-action attendance-present"
    : "attendance-action attendance-absent";
  button.textContent = isPresent ? "✓ Present" : "✕ Absent";
  button.setAttribute(
    "aria-pressed",
    String(student.attendanceByDate.get(attendanceDateInput.value) === status)
  );
  button.addEventListener("click", () => {
    const selectedDate = attendanceDateInput.value;
    if (!selectedDate) {
      showFormMessage("Choose an attendance date before marking a student.", true);
      attendanceDateInput.focus();
      return;
    }

    student.attendanceByDate.set(selectedDate, status);
    showFormMessage("", false);
    renderStudents();
    updateAttendancePercentage();
    if (reportHasBeenGenerated) {
      renderReport();
    }
  });

  return button;
}

function renderStudents() {
  while (attendanceTableBody.firstChild) {
    attendanceTableBody.removeChild(attendanceTableBody.firstChild);
  }

  const selectedDate = attendanceDateInput.value;

  students.forEach((student) => {
    const row = document.createElement("tr");
    const nameCell = document.createElement("td");
    const registerCell = document.createElement("td");
    const dateCell = document.createElement("td");
    const statusCell = document.createElement("td");
    const currentStatus = student.attendanceByDate.get(selectedDate);
    const actions = document.createElement("div");

    nameCell.textContent = student.name;
    registerCell.textContent = student.registerNumber;
    dateCell.textContent = selectedDate || "—";
    statusCell.textContent = currentStatus || "Not marked";

    actions.className = "attendance-actions";
    actions.append(
      createAttendanceButton(student, "Present"),
      createAttendanceButton(student, "Absent")
    );
    statusCell.append(actions);
    row.append(nameCell, registerCell, dateCell, statusCell);
    attendanceTableBody.append(row);
  });

  if (students.size === 0) {
    const emptyRow = document.createElement("tr");
    const emptyCell = document.createElement("td");
    emptyCell.colSpan = 4;
    emptyCell.textContent = "No attendance records yet.";
    emptyRow.append(emptyCell);
    attendanceTableBody.append(emptyRow);
  }
}

attendanceForm.addEventListener("submit", (event) => {
  event.preventDefault();

  if (!attendanceForm.reportValidity()) {
    return;
  }

  const name = studentNameInput.value.trim();
  const registerNumber = registerNumberInput.value.trim();
  const date = attendanceDateInput.value;
  const selectedStatus = attendanceForm.querySelector(
    'input[name="attendanceStatus"]:checked'
  );

  if (!name || !registerNumber) {
    showFormMessage("Enter both the student name and register number.", true);
    return;
  }

  if (!date || !selectedStatus) {
    showFormMessage("Choose a date and attendance status.", true);
    return;
  }

  const registerKey = registerNumber.toLocaleLowerCase();
  if (students.has(registerKey)) {
    showFormMessage("A student with this register number already exists.", true);
    registerNumberInput.focus();
    return;
  }

  students.set(registerKey, {
    name,
    registerNumber,
    attendanceByDate: new Map([[date, selectedStatus.value]])
  });

  showFormMessage("Student and attendance record added.", false);
  const selectedDate = date;
  attendanceForm.reset();
  attendanceDateInput.value = selectedDate;
  renderStudents();
  updateAttendancePercentage();
  if (reportHasBeenGenerated) {
    renderReport();
  }
});

attendanceDateInput.addEventListener("change", renderStudents);
generateReportButton.addEventListener("click", renderReport);

if (!attendanceDateInput.value) {
  attendanceDateInput.value = getLocalDateString();
}

renderStudents();
updateAttendancePercentage();