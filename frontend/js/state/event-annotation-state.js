let _eventAnnotationState = {
  schema: null,
  categories: [],
  currentCategory: 0,
  expandedCategories: new Set([0]),
  data: {},
  selectionAnnotations: [],
  currentSelection: null,
  highlightColors: {},
  isSelectionMode: false,
  targetAttribute: null,
  canAnnotate: true,
};

let _entityModalData = {
  containerId: null,
  categoryId: null,
  attrId: null,
  fields: [],
};

function getEventAnnotationState() {
  return { 
    ..._eventAnnotationState,
    expandedCategories: new Set(_eventAnnotationState.expandedCategories),
    data: JSON.parse(JSON.stringify(_eventAnnotationState.data)),
    selectionAnnotations: [..._eventAnnotationState.selectionAnnotations]
  };
}

function setEventAnnotationState(newState) {
  _eventAnnotationState = { ..._eventAnnotationState, ...newState };
}

function resetEventAnnotationState() {
  _eventAnnotationState = {
    schema: null,
    categories: [],
    currentCategory: 0,
    expandedCategories: new Set([0]),
    data: {},
    selectionAnnotations: [],
    currentSelection: null,
    highlightColors: {},
    isSelectionMode: false,
    targetAttribute: null,
    canAnnotate: true,
  };
}

function toggleCategory(index) {
  if (_eventAnnotationState.expandedCategories.has(index)) {
    _eventAnnotationState.expandedCategories.delete(index);
  } else {
    _eventAnnotationState.expandedCategories.add(index);
  }
}

function toggleAllCategories(expand) {
  if (expand) {
    _eventAnnotationState.categories.forEach((_, i) => _eventAnnotationState.expandedCategories.add(i));
  } else {
    _eventAnnotationState.expandedCategories.clear();
  }
}

function updateEventAttribute(categoryId, attributeId, value) {
  if (!_eventAnnotationState.data[categoryId]) {
    _eventAnnotationState.data[categoryId] = {};
  }
  _eventAnnotationState.data[categoryId][attributeId] = value;
}

function getEntityModalData() {
  return { ..._entityModalData };
}

function setEntityModalData(data) {
  _entityModalData = { ..._entityModalData, ...data };
}

function resetEntityModalData() {
  _entityModalData = {
    containerId: null,
    categoryId: null,
    attrId: null,
    fields: [],
  };
}

function renderQuickTargetOptions() {
  const options = [];
  _eventAnnotationState.categories.forEach(cat => {
    cat.attributes.forEach(attr => {
      if (attr.support_selection) {
        options.push(`<option value="${cat.id}:${attr.id}">${cat.icon} ${cat.name} - ${attr.name}</option>`);
      }
    });
  });
  return options.join('');
}

function updateCategoryDataFromSelection(categoryId, attributeId, text) {
  if (!_eventAnnotationState.data[categoryId]) {
    _eventAnnotationState.data[categoryId] = {};
  }

  const category = _eventAnnotationState.categories.find(c => c.id === categoryId);
  if (!category || !attributeId) return;

  const attribute = category.attributes.find(a => a.id === attributeId);
  if (!attribute) return;

  if (attribute.type === 'text' || attribute.type === 'textarea' || attribute.type === 'select') {
    _eventAnnotationState.data[categoryId][attributeId] = text;
  } else if (attribute.type === 'tag_select' && attribute.multi_select) {
    if (!_eventAnnotationState.data[categoryId][attributeId]) {
      _eventAnnotationState.data[categoryId][attributeId] = [];
    }
    if (!_eventAnnotationState.data[categoryId][attributeId].includes(text)) {
      _eventAnnotationState.data[categoryId][attributeId].push(text);
    }
  }
}
