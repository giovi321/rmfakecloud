import { BsChevronRight } from "react-icons/bs";

// The path from My Files (or Trash) to the node, as the page heading. Earlier
// steps are buttons back up the tree; the last one is where you are.
// react-arborist puts an unnamed internal root above the top level: skip it.
function chain(node) {
    const nodes = [];
    for (let n = node; n; n = n.parent) {
        if (n.data && n.data.name) nodes.unshift(n);
    }
    return nodes;
}

export default function NameTag({ node, onSelect }) {
    const nodes = chain(node);
    return (
        <h1 className="crumbs">
            {nodes.map((n, i) => {
                const last = i === nodes.length - 1;
                return (
                    <span key={n.id} className="d-inline-flex align-items-center">
                        {i > 0 && <BsChevronRight className="crumb-sep" aria-hidden="true" />}
                        {last ? (
                            <span className="crumb-current" aria-current="page">{n.data.name}</span>
                        ) : (
                            <button type="button" className="crumb" onClick={() => onSelect(n)}>
                                {n.data.name}
                            </button>
                        )}
                    </span>
                );
            })}
        </h1>
    );
}
