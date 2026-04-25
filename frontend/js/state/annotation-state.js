let _annotateState = {
  datasetId: null,
  items: [],
  currentIndex: 0,
  project: null,
  dataset: null,
  isEditing: false,
};

function getAnnotateState() {
  return { ..._annotateState };
}

function setAnnotateState(newState) {
  _annotateState = { ..._annotateState, ...newState };
}

function resetAnnotateState() {
  _annotateState = {
    datasetId: null,
    items: [],
    currentIndex: 0,
    project: null,
    dataset: null,
    isEditing: false,
  };
}

let _selectedLabel = null;
let _nerEntities = [];
let _nerLabels = [];
let _nerSelection = null;
let _nerSelectedLabel = null;

function getSelectedLabel() {
  return _selectedLabel;
}

function setSelectedLabel(label) {
  _selectedLabel = label;
}

function getNerEntities() {
  return [..._nerEntities];
}

function setNerEntities(entities) {
  _nerEntities = [...entities];
}

function addNerEntity(entity) {
  _nerEntities.push(entity);
}

function removeNerEntity(index) {
  _nerEntities.splice(index, 1);
}

function resetNerState() {
  _selectedLabel = null;
  _nerEntities = [];
  _nerLabels = [];
  _nerSelection = null;
  _nerSelectedLabel = null;
}

let _projectsCache = {};

function getProjectsCache() {
  return { ..._projectsCache };
}

function setProjectsCache(projects) {
  _projectsCache = {};
  projects.forEach(p => { _projectsCache[p.id] = p; });
}

let _labelsChips = null;
let _editLabelsChips = null;

function setLabelsChips(chips) {
  _labelsChips = chips;
}

function getLabelsChips() {
  return _labelsChips;
}

function setEditLabelsChips(chips) {
  _editLabelsChips = chips;
}

function getEditLabelsChips() {
  return _editLabelsChips;
}
