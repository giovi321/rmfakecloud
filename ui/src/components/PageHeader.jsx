// One title row per page: the heading on the left, the page's own actions on
// the right. Sections inside a page pass level={2}.
export default function PageHeader({ title, level = 1, children }) {
  const Heading = level === 1 ? "h1" : "h2";
  return (
    <div className="page-header">
      <Heading>{title}</Heading>
      {children && <div className="page-actions">{children}</div>}
    </div>
  );
}
