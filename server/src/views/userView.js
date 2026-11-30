export const userView = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  createdAt: user.createdAt,
});

export const sessionView = (token, user) => ({ token, user: userView(user) });
