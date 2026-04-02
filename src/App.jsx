import { useState, useEffect } from "react";
import {
  LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer
} from "recharts";

const initialData = [
  { id: 1, date: "2026-04-01", amount: 5000, category: "Salary", type: "income" },
  { id: 2, date: "2026-04-02", amount: 1200, category: "Food", type: "expense" },
  { id: 3, date: "2026-04-03", amount: 800, category: "Travel", type: "expense" },
  { id: 4, date: "2026-04-04", amount: 2000, category: "Freelance", type: "income" }
];

const categories = ["Salary", "Food", "Travel", "Freelance"];

export default function App() {
  const [transactions, setTransactions] = useState(() => {
    const saved = localStorage.getItem("transactions");
    return saved ? JSON.parse(saved) : initialData;
  });

  const [role, setRole] = useState("viewer");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sort, setSort] = useState("latest");

  const [editId, setEditId] = useState(null);
  const [editData, setEditData] = useState({});

  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    category: "",
    amount: "",
    type: "income"
  });

  useEffect(() => {
    localStorage.setItem("transactions", JSON.stringify(transactions));
  }, [transactions]);

  const income = transactions.filter(t => t.type === "income")
    .reduce((a, t) => a + t.amount, 0);

  const expense = transactions.filter(t => t.type === "expense")
    .reduce((a, t) => a + t.amount, 0);

  const balance = income - expense;

  const highestExpense = transactions
    .filter(t => t.type === "expense")
    .sort((a, b) => b.amount - a.amount)[0]?.category || "N/A";

  const monthlyDiff = balance;

  let filtered = transactions.filter(t =>
    (filter === "all" || t.type === filter)
  );

  if (categoryFilter !== "all") {
    filtered = filtered.filter(t => t.category === categoryFilter);
  }

  filtered = filtered.filter(t =>
    t.category.toLowerCase().includes(search.toLowerCase()) ||
    t.type.toLowerCase().includes(search.toLowerCase()) ||
    t.amount.toString().includes(search) ||
    t.date.includes(search)
  );

  if (sort === "latest") {
    filtered = [...filtered].sort((a, b) => new Date(b.date) - new Date(a.date));
  } else if (sort === "oldest") {
    filtered = [...filtered].sort((a, b) => new Date(a.date) - new Date(b.date));
  } else if (sort === "high") {
    filtered = [...filtered].sort((a, b) => b.amount - a.amount);
  } else if (sort === "low") {
    filtered = [...filtered].sort((a, b) => a.amount - b.amount);
  }

  const sortedChartData = [...transactions].sort(
    (a, b) => new Date(a.date) - new Date(b.date)
  );

  const categoryData = Object.values(
    transactions.reduce((acc, t) => {
      if (t.type === "expense") {
        acc[t.category] = acc[t.category] || { name: t.category, value: 0 };
        acc[t.category].value += t.amount;
      }
      return acc;
    }, {})
  );

  const COLORS = ["#ef4444", "#22c55e", "#3b82f6", "#f59e0b"];

  const handleAdd = () => {
    if (!formData.category || !formData.amount) return;

    setTransactions([
      ...transactions,
      {
        id: Date.now(),
        date: new Date().toISOString().split("T")[0],
        category: formData.category,
        amount: Number(formData.amount),
        type: formData.type
      }
    ]);

    setFormData({ category: "", amount: "", type: "income" });
    setShowForm(false);
  };

  const handleDelete = (id) => {
    setTransactions(transactions.filter(t => t.id !== id));
  };

  const handleEdit = (t) => {
    setEditId(t.id);
    setEditData(t);
  };

  const handleUpdate = () => {
    setTransactions(transactions.map(t =>
      t.id === editId ? editData : t
    ));
    setEditId(null);
  };

  const exportCSV = () => {
    const rows = [
      ["Date", "Category", "Amount", "Type"],
      ...transactions.map(t => [t.date, t.category, t.amount, t.type])
    ];

    const csv = rows.map(r => r.join(",")).join("\n");
    const blob = new Blob([csv]);
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "transactions.csv";
    a.click();
  };

  return (
    <div className="p-6 min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 text-white">

      <div className="flex justify-between mb-6">
        <h1 className="text-3xl font-bold">Finance Dashboard</h1>
        <span className="text-gray-400">{new Date().toDateString()}</span>
      </div>

      <div className="mb-4">
        <label className="mr-2">Role:</label>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="px-3 py-2 rounded bg-white text-black"
        >
          <option value="viewer">Viewer</option>
          <option value="admin">Admin</option>
        </select>
      </div>

      <div className="grid md:grid-cols-3 gap-4 mb-6">
        <Card title="Balance" value={balance} />
        <Card title="Income" value={income} />
        <Card title="Expense" value={expense} />
      </div>

      <div className="grid md:grid-cols-2 gap-4 mb-6">
        <Box title="Trend">
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={sortedChartData}>
              <XAxis dataKey="date" stroke="#ccc" />
              <YAxis stroke="#ccc" />
              <Tooltip />
              <Line type="monotone" dataKey="amount" stroke="#3b82f6" />
            </LineChart>
          </ResponsiveContainer>
        </Box>

        <Box title="Spending">
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={categoryData} dataKey="value">
                {categoryData.map((entry, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </Box>
      </div>

      <div className="flex gap-2 mb-4">
        <input placeholder="Search"
          className="p-2 rounded bg-gray-700 text-white border border-gray-600"
          onChange={(e) => setSearch(e.target.value)} />

        <select className="p-2 rounded bg-gray-700 text-white border border-gray-600"
          onChange={(e) => setFilter(e.target.value)}>
          <option value="all">All</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>

        <select className="p-2 rounded bg-gray-700 text-white border border-gray-600"
          onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="all">All Categories</option>
          {categories.map((c, i) => <option key={i}>{c}</option>)}
        </select>

        <select className="p-2 rounded bg-gray-700 text-white border border-gray-600"
          onChange={(e) => setSort(e.target.value)}>
          <option value="latest">Latest</option>
          <option value="oldest">Oldest</option>
          <option value="high">High → Low</option>
          <option value="low">Low → High</option>
        </select>

        <button onClick={exportCSV} className="bg-purple-600 px-3 py-2 rounded">
          Export CSV
        </button>
      </div>

      {/* TABLE */}
      {filtered.length === 0 ? (
        <p className="text-center text-gray-400">No transactions 🚫</p>
      ) : (
        <table className="w-full bg-gray-800 rounded-xl">
          <thead>
            <tr>
              <th>Date</th>
              <th>Category</th>
              <th>Amount</th>
              <th>Type</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {filtered.map(t => (
              <tr key={t.id} className="text-center border-t border-gray-700">
                <td>{t.date}</td>
                <td>{t.category}</td>
                <td className={t.type === "income" ? "text-green-400" : "text-red-400"}>
                  ₹ {t.amount}
                </td>
                <td>{t.type}</td>
                <td>
                  {role === "admin" && (
                    <>
                      <button onClick={() => handleEdit(t)} className="text-blue-400 mr-2">Edit</button>
                      <button onClick={() => handleDelete(t.id)} className="text-red-400">Delete</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* ADD FORM */}
      {role === "admin" && (
        <>
          <button onClick={() => setShowForm(!showForm)}
            className="mt-4 bg-blue-600 px-4 py-2 rounded">
            Add Transaction
          </button>

          {showForm && (
            <div className="mt-4 bg-gray-800 p-4 rounded">

              {/* ✅ CATEGORY DROPDOWN */}
              <select
                value={formData.category}
                onChange={(e) =>
                  setFormData({ ...formData, category: e.target.value })
                }
                className="p-2 m-2 bg-gray-700 text-white rounded"
              >
                <option value="">Select Category</option>
                {categories.map((c, i) => (
                  <option key={i} value={c}>{c}</option>
                ))}
              </select>

              <input type="number" placeholder="Amount"
                value={formData.amount}
                onChange={(e) =>
                  setFormData({ ...formData, amount: e.target.value })
                }
                className="p-2 m-2 bg-gray-700 text-white rounded" />

              <select value={formData.type}
                onChange={(e) =>
                  setFormData({ ...formData, type: e.target.value })
                }
                className="p-2 m-2 bg-gray-700 text-white rounded">
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>

              <button onClick={handleAdd}
                className="bg-green-600 px-3 py-2 rounded">
                Save
              </button>
            </div>
          )}
        </>
      )}

      {/* EDIT FORM */}
      {editId && (
        <div className="mt-6 bg-gray-800 p-4 rounded">

          {/* ✅ CATEGORY DROPDOWN */}
          <select
            value={editData.category}
            onChange={(e) =>
              setEditData({ ...editData, category: e.target.value })
            }
            className="p-2 m-2 bg-gray-700 text-white rounded"
          >
            {categories.map((c, i) => (
              <option key={i} value={c}>{c}</option>
            ))}
          </select>

          <input type="number"
            value={editData.amount}
            onChange={(e) =>
              setEditData({ ...editData, amount: Number(e.target.value) })
            }
            className="p-2 m-2 bg-gray-700 text-white rounded" />

          <select value={editData.type}
            onChange={(e) =>
              setEditData({ ...editData, type: e.target.value })
            }
            className="p-2 m-2 bg-gray-700 text-white rounded">
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>

          <button onClick={handleUpdate}
            className="bg-yellow-500 px-3 py-2 rounded">
            Update
          </button>

          <button onClick={() => setEditId(null)}
            className="bg-gray-500 px-3 py-2 rounded ml-2">
            Cancel
          </button>
        </div>
      )}

      {/* INSIGHTS */}
      <div className="mt-6 bg-gradient-to-r from-blue-600 to-indigo-600 p-5 rounded-xl">
        <h2>Insights</h2>
        <p>Highest Expense Category: {highestExpense}</p>
        <p>Total Transactions: {transactions.length}</p>
        <p>Savings: ₹ {balance}</p>
        <p>Monthly Difference: ₹ {monthlyDiff}</p>
      </div>
    </div>
  );
}

function Card({ title, value }) {
  return (
    <div className="bg-gray-800 p-5 rounded-2xl">
      <h2 className="text-gray-400">{title}</h2>
      <p className="text-2xl font-bold">₹ {value}</p>
    </div>
  );
}

function Box({ title, children }) {
  return (
    <div className="bg-gray-800 p-4 rounded-2xl">
      <h3>{title}</h3>
      {children}
    </div>
  );
}