import { useEffect, useMemo, useRef } from "react";
import { BsArrowDown, BsArrowUp, BsArrowDownUp } from "react-icons/bs";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
} from "@tanstack/react-table";
import FileIcon from "./FileIcon";
import moment from "moment";

// optional: load user-specific locale from config
// moment.locale(locale); // eg. 'de' or 'fr'

function itemCount(n) {
  if (n === 0) return 'Empty';
  return n === 1 ? '1 item' : `${n} items`;
}

function formatBytes(bytes) {
  if(bytes === 0) return '0 Bytes';
  let k = 1024,
    sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'],
    i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// A native checkbox only shows its third state through the DOM property
function SelectAllCheckbox({ checked, indeterminate, onChange }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      className="form-check-input filelist-checkbox"
      checked={checked}
      onChange={onChange}
      aria-label="Select all"
    />
  );
}

const columnClass = {
  metadata: "col-size",
  lastModified: "col-modified",
};

export default function FileListViewer({ listStyle, files, onSelect, selectedIds = [], onSelectItem, onSelectAll }) {
  const onClickItem = (file) => {
    onSelect(file);
  }

  const allIds = (files || []).map((f) => f.id);
  const selectedHere = allIds.filter((id) => selectedIds.includes(id));
  const allSelected = allIds.length > 0 && selectedHere.length === allIds.length;
  const someSelected = selectedHere.length > 0 && !allSelected;

  const isFolderClassName = (item) => {
    if (item.isFolder) return "filelist-name is-folder";
    return "filelist-name";
  }

  // Define columns for TanStack Table
  const columns = useMemo(
    () => [
      {
        id: 'select',
        header: () => (
          <SelectAllCheckbox
            checked={allSelected}
            indeterminate={someSelected}
            onChange={() => onSelectAll && onSelectAll(allSelected ? [] : allIds)}
          />
        ),
        cell: ({ row }) => (
          <input
            type="checkbox"
            checked={selectedIds.includes(row.original.id)}
            onChange={() => onSelectItem && onSelectItem(row.original.id)}
            onClick={(e) => e.stopPropagation()}
            className="form-check-input filelist-checkbox"
            aria-label={`Select ${row.original.data.name}`}
          />
        ),
        enableSorting: false,
      },
      {
        id: 'icon',
        header: '',
        cell: ({ row }) => <span className="filelist-icon"><FileIcon file={row.original.data} /></span>,
        enableSorting: false,
      },
      {
        accessorKey: 'data.name',
        id: 'name',
        header: 'Name',
        cell: ({ row }) => (
          <div className={isFolderClassName(row.original)} title={row.original.data.name}>
            {row.original.data.name}
          </div>
        ),
        sortingFn: (rowA, rowB) => {
          return rowA.original.data.name.localeCompare(rowB.original.data.name);
        },
      },
      {
        id: 'metadata',
        header: 'Size',
        accessorFn: (row) => row.isLeaf ? row.data.size : row.children?.length || 0,
        cell: ({ row }) => (
          <div className="filelist-metadata">
            {!row.original.isLeaf && <span>{itemCount(row.original.children?.length || 0)}</span>}
            {row.original.isLeaf && <span>{formatBytes(row.original.data.size)}</span>}
          </div>
        ),
        sortingFn: (rowA, rowB) => {
          const valA = rowA.original.isLeaf ? rowA.original.data.size : rowA.original.children?.length || 0;
          const valB = rowB.original.isLeaf ? rowB.original.data.size : rowB.original.children?.length || 0;
          return valA - valB;
        },
      },
      {
        accessorKey: 'data.lastModified',
        id: 'lastModified',
        header: 'Modified',
        cell: ({ row }) => (
          <div className="filelist-metadata">
            {moment(row.original.data.lastModified).format('L')}{" "}
            {moment(row.original.data.lastModified).format('LT')}
          </div>
        ),
        sortingFn: (rowA, rowB) => {
          const dateA = new Date(rowA.original.data.lastModified);
          const dateB = new Date(rowB.original.data.lastModified);
          return dateA.getTime() - dateB.getTime();
        },
        sortDescFirst: true, // Default to newest first for this column
      },
    ],
    [selectedIds, onSelectItem, onSelectAll, allSelected, someSelected, allIds.join(",")]
  );

  const table = useReactTable({
    data: files,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    enableSortingRemoval: false, // Always have a sort direction
    initialState: {
      sorting: [
        {
          id: 'lastModified',
          desc: true, // Default: newest first
        },
      ],
    },
  });

  if (!files || files.length === 0) {
    return <div className="filelist-empty">This folder is empty</div>;
  }

  const gridItem = (file) => {
    const selected = selectedIds.includes(file.id);
    return (
      <div
        className={`filegrid-item${selected ? " is-selected" : ""}`}
        key={file.id}
        onClick={() => onClickItem(file)}
        onKeyDown={(e) => { if (e.key === "Enter" && e.target === e.currentTarget) onClickItem(file); }}
        tabIndex={0}
      >
        <input
          type="checkbox"
          checked={selected}
          onClick={e => e.stopPropagation()}
          onChange={() => onSelectItem && onSelectItem(file.id)}
          className="form-check-input filelist-checkbox"
          aria-label={`Select ${file.data.name}`}
        />
        <div className="filegrid-icon">
          <FileIcon file={file.data} />
        </div>
        <div className={`filegrid-name${file.isLeaf ? "" : " is-folder"}`} title={file.data.name}>
          {file.data.name}
        </div>
        <div className="filegrid-metadata">
          {file.isLeaf ? formatBytes(file.data.size) : itemCount(file.children?.length || 0)}
        </div>
      </div>
    );
  };

  const sortIcon = (column) => {
    const dir = column.getIsSorted();
    if (dir === 'asc') return <BsArrowUp aria-hidden="true" />;
    if (dir === 'desc') return <BsArrowDown aria-hidden="true" />;
    return <BsArrowDownUp aria-hidden="true" style={{ opacity: 0.5 }} />;
  };

  return (
    <>
      {listStyle === "list" && (
        <div className="filelist mt-3" role="table" aria-label="Files">
          {table.getHeaderGroups().map(headerGroup => (
            <div key={headerGroup.id} className="filelist-header" role="row">
              {headerGroup.headers.map(header => {
                const column = header.column;
                const content = header.isPlaceholder ? null : flexRender(column.columnDef.header, header.getContext());
                const cls = `filelist-header-cell ${columnClass[column.id] || ""}`;
                if (!column.getCanSort()) {
                  return <div key={header.id} className={cls} role="columnheader">{content}</div>;
                }
                const dir = column.getIsSorted();
                return (
                  <button
                    key={header.id}
                    type="button"
                    role="columnheader"
                    aria-sort={dir === 'asc' ? 'ascending' : dir === 'desc' ? 'descending' : 'none'}
                    className={`${cls} sortable${dir ? " sorted" : ""}`}
                    onClick={column.getToggleSortingHandler()}
                  >
                    {content}
                    {sortIcon(column)}
                  </button>
                );
              })}
            </div>
          ))}

          {table.getRowModel().rows.map(row => (
            <div
              key={row.id}
              role="row"
              className={`filelist-item${selectedIds.includes(row.original.id) ? " is-selected" : ""}`}
              onClick={() => onClickItem(row.original)}
              onKeyDown={(e) => { if (e.key === "Enter" && e.target === e.currentTarget) onClickItem(row.original); }}
              tabIndex={0}
            >
              {row.getVisibleCells().map(cell => (
                <div key={cell.id} role="cell" className={columnClass[cell.column.id] || ""} style={{ minWidth: 0 }}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {listStyle === "grid" && (
        <div className="filegrid">
          {files.filter(f => !f.isLeaf).map(gridItem)}
          {files.filter(f => f.isLeaf).map(gridItem)}
        </div>
      )}
    </>
  );
}
