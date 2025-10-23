export function SuwellOffice() {
  this.fileId = '';
  this.token = '';
  this.fileUnid = '';
  this.docApi = null;
  this.businessParams = null;
  this.preview = function (param, callback) {
    this.edit(param, callback);
  };
  this.edit = function (param, callback) {
    this.fileId = param.docId;
    console.log('fileId:', this.fileId);
    this.token = param.token;
    this.fileUnid = param.fileUnid;
    this.businessParams = param.businessParams;
    if (this.businessParams == null) {
      this.businessParams = {};
    }
    this.docApi = new DocApi.DocEditor('suwell-' + this.fileId);
    console.log('开始监听文档');
    this.doDocumentMonitor(callback);
  };
  this.doDocumentMonitor = function (callback) {
    var that = this;
    this.docApi.documentMonitor(this.fileUnid, function (data) {
      if (data.type === 'editorReady') {
        //编辑器加载完成！
        console.log('编辑器加载完成！');
      } else if (data.type === 'ready') {
        console.log('文档加载完成');
        if (callback) {
          callback(that);
        }
      } else if (data.type === 'selectText') {
        //监听到选中文本
        console.log('监听到选中文本');
      } else if (data.type === 'click') {
        //监听到点击文档
        console.log('监听到点击文档');
      } else if (data.type === 'removeComment') {
        //监听到移除批注
        console.log('监听到移除批注');
      } else if (data.type === 'positionComment') {
        //监听到定位到右侧批注
        console.log('监听到定位到右侧批注');
      } else if (data.type === 'pageData') {
        //监听到获取页面数据
        console.log('监听到获取页面数据');
      }
    });
  };
  this.showAllComments = function () {
    this.docApi.check.showAllComments();
  };
  this.hideAllComments = function () {
    this.docApi.check.hideAllComments();
  };
  this.replaceBookmark = function (bookmarkData) {
    this.docApi.bookmark.fillBookmarkData(bookmarkData);
  };
  this.hideRedHeadBookmark = function (params) {
    this.docApi.bookmark.hideRedHeadBookmark(params, function (success) {
      console.log('隐藏红头', success);
    });
  };
  this.showRedHeadBookmark = function (params) {
    this.docApi.bookmark.showRedHeadBookmark(params, function (success) {
      console.log('显示红头', success);
    });
  };
  this.close = function (btnId, callback) {
    this.docApi.removeMonitor();
    if (callback) {
      callback();
    }
  };
  this.save = function (params, successCallback, failCallback) {
    var that = this;
    if (!params) {
      params = {};
    }
    params.async = false;
    that.docApi.save(
      params,
      function (result) {
        //{success:true, fileUnid: 20240723234813QJ70490ED7A4264388}
        if (result.success) {
          if (successCallback) {
            successCallback(result);
          }
        } else {
          if (failCallback) {
            failCallback(result);
          }
        }
      },
      true,
    );
  };
}
