import { BsFilePdf, BsFolder, BsFileEarmark, BsFileEarmarkText, BsCloud, BsFile, BsTrash, BsTablet } from "react-icons/bs";

export default function FileIcon({ file }) {

  const Icon = () => {
    if (!!file.icon) {
      switch (file.icon) {
        case "device":
          return <BsTablet />
        case "trash":
          return <BsTrash />
        case "cloud":
          return <BsCloud />
        default:
          return <BsFile />
      }
    }

    if (file.isFolder) {
      return <BsFolder />
    }

    if (file.type === "pdf") {
      return <BsFilePdf />
    }

    if (file.type === "notebook") {
      return <BsFileEarmarkText />
    }

    return <BsFileEarmark />
  }

  return (
    <span className="fileicon" style={{ padding: '0 0.5em 0 0', display: 'inline-flex' }} aria-hidden="true">
      <Icon />
    </span>
  );
}
