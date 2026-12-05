import { useEffect, useState } from "react";
import { Button, Form } from "react-bootstrap";
import Modal from 'react-bootstrap/Modal';
import { BsFillGridFill, BsFolderPlus, BsTrash } from "react-icons/bs";
import { FaList } from "react-icons/fa";
import { ToggleButton, ToggleButtonGroup } from "react-bootstrap";

import apiservice from "../../services/api.service"

import Upload from "./Upload"
import FileList from "./FileList";
import NameTag from "../../components/NameTag"
import { toast } from "react-toastify";

export default function Folder({ selection, onSelect, onUpdate }) {
  const [listStyle, setListStyle] = useState("list");
  const [folderName, setFolderName] = useState("");
  const [showCreateFileModal, setShowCreateFolder] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

  const folder = selection

  // A selection belongs to the folder it was made in
  useEffect(() => setSelectedIds([]), [selection?.id]);

  const onCreateFolderClick = async () => {
    await apiservice.createFolder({ name: folderName, parentId: selection.id });
    setFolderName("");
    setShowCreateFolder(false);

    onUpdate();
  }

  const onDeleteClick = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Are you sure you want to delete the selected item(s)?`)) return;
    for (const id of selectedIds) {
      const file = folder.children.find(f => f.id === id);
      const name = file?.data?.name || id;
      try {
        await apiservice.deleteDocument(id);
        toast.success(`Deleted ${name}`);
      } catch (e) {
        toast.error(`Failed to delete ${name}`);
      }
    }
    setSelectedIds([]);
    onUpdate();
  }

  const fileUploaded = () => {
    onUpdate();
  }

  const handleSelectItem = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSelectAll = (ids) => setSelectedIds(ids);

  // this should generally not happen, but just in case
  if (!folder) {
    return null
  }
  const selectedCount = selectedIds.length;
  return (
    <>
      <div className="folder-toolbar">
        <NameTag node={folder} onSelect={onSelect} />
        <div className="folder-actions">
          <Button size="sm" variant="outline-secondary" onClick={() => setShowCreateFolder(true)}>
            <BsFolderPlus aria-hidden="true" /> New folder
          </Button>
          <Button size="sm" variant="outline-danger" onClick={onDeleteClick} disabled={selectedCount === 0}>
            <BsTrash aria-hidden="true" /> {selectedCount > 0 ? `Delete ${selectedCount}` : "Delete"}
          </Button>
          <ToggleButtonGroup type="radio" value={listStyle} onChange={(v) => setListStyle(v)} name="view">
            <ToggleButton id="view-list" size="sm" value="list" variant="outline-secondary" aria-label="List view" title="List view">
              <FaList aria-hidden="true" />
            </ToggleButton>
            <ToggleButton id="view-grid" size="sm" value="grid" variant="outline-secondary" aria-label="Grid view" title="Grid view">
              <BsFillGridFill aria-hidden="true" />
            </ToggleButton>
          </ToggleButtonGroup>
        </div>
      </div>

      <Upload filesUploaded={fileUploaded} uploadFolder={selection.id}></Upload>
      <FileList
        listStyle={listStyle}
        files={folder.children}
        onSelect={onSelect}
        selectedIds={selectedIds}
        onSelectItem={handleSelectItem}
        onSelectAll={handleSelectAll}
      />

      <Modal show={showCreateFileModal} onHide={() => setShowCreateFolder(false)} centered>
        <Form onSubmit={(e) => { e.preventDefault(); if (folderName.trim()) onCreateFolderClick(); }}>
          <Modal.Header closeButton>
            <Modal.Title as="h2" className="fs-5">New folder</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Form.Label htmlFor="new-folder-name">Name</Form.Label>
            <Form.Control id="new-folder-name" autoFocus type="text" value={folderName} onChange={(e) => setFolderName(e.currentTarget.value)} />
          </Modal.Body>
          <Modal.Footer>
            <Button variant="outline-secondary" onClick={() => setShowCreateFolder(false)}>Cancel</Button>
            <Button variant="primary" type="submit" disabled={!folderName.trim()}>Create folder</Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </>
  );
}
