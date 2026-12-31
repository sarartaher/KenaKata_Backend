import { User } from "../modules/user/model.js";

async function loadCurrentUser(req, res) {
  if (!req.user?.email) {
    res.status(401).json({ message: "Please log in first" });
    return null;
  }

  const dbUser = await User.findOne({ email: req.user.email.toLowerCase() }).lean();
  if (!dbUser) {
    res.status(401).json({ message: "User account not found" });
    return null;
  }

  req.dbUser = dbUser;
  return dbUser;
}

export async function verifyUser(req, res, next) {
  try {
    const dbUser = await loadCurrentUser(req, res);
    if (!dbUser) return;

    if (dbUser.role !== "user") {
      return res.status(403).json({ message: "Buyer access required" });
    }
    next();
  } catch (error) {
    res.status(500).json({ message: "Role verification failed", error: error.message });
  }
}

export async function verifyOperator(req, res, next) {
  try {
    const dbUser = await loadCurrentUser(req, res);
    if (!dbUser) return;

    if (dbUser.role !== "operator") {
      return res.status(403).json({ message: "Operator access required" });
    }
    next();
  } catch (error) {
    res.status(500).json({ message: "Role verification failed", error: error.message });
  }
}

export async function verifyVerifiedOperator(req, res, next) {
  try {
    const dbUser = await loadCurrentUser(req, res);
    if (!dbUser) return;

    if (dbUser.role !== "operator") {
      return res.status(403).json({ message: "Operator access required" });
    }
    if (!dbUser.isVerified) {
      return res.status(403).json({
        message: "Your operator account is waiting for admin verification",
      });
    }
    next();
  } catch (error) {
    res.status(500).json({ message: "Role verification failed", error: error.message });
  }
}

export async function verifyAdmin(req, res, next) {
  try {
    const dbUser = await loadCurrentUser(req, res);
    if (!dbUser) return;

    if (dbUser.role !== "admin") {
      return res.status(403).json({ message: "Admin access is required" });
    }
    next();
  } catch (error) {
    res.status(500).json({ message: "Role verification failed", error: error.message });
  }
}

export async function attachCurrentUser(req, res, next) {
  try {
    const dbUser = await loadCurrentUser(req, res);
    if (!dbUser) return;
    next();
  } catch (error) {
    res.status(500).json({ message: "User lookup failed", error: error.message });
  }
}
