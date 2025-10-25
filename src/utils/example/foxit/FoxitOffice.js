export function FoxitOffice() {
  this.docId = '';
  this.fxapi = null;
  this.editorUrl = '';
  this.preview = function (param, callback) {
    this.edit(param, callback);
  };
  this.edit = function (param, callback) {
    this.docId = param.docId;
    this.editorUrl = param.editorUrl;
    this.fxapi = window.getFrameAPI(this.docId);
    const _this = this;
    this.fxapi.AddActionEventListener('documentLoaded', function (res) {
      _this.fxapi.CallFrameAPI('disableAutoSave', { disable: true });
      _this.fxapi.CallFrameAPI('trackChange', { status: false });
      if (callback) {
        callback(_this);
      }
      // this.initBookmarkValue(_this.isDoGenerateRedHead, function () {
      //   if (!isStart && !isRedHead) {
      //     //开启修订模式，status 当为 true 时表示开启修订。 为 false 时关闭修订。
      //     _this.fxapi.CallFrameAPI("trackChange", {status: true});
      //     //预览模式，mode： 指明预览需要进入的模式,all 表明为所有修订标记， final 表明无标记编辑， original 表明修订前状态（只读）。
      //     // _this.fxapi.CallFrameAPI("viewMode",{ mode: "all"});
      //   } else {
      //     _this.fxapi.CallFrameAPI("viewMode",{ mode: "final"});
      //   }
      // });
    });
  };

  this.showAllComments = function () {
    this.fxapi.CallFrameAPI('viewMode', { mode: 'all' });
  };
  this.hideAllComments = function () {
    this.fxapi.CallFrameAPI('viewMode', { mode: 'final' });
  };
  this.generateFromReadHeadTemplate = function (headerTemplateUrl, callback) {
    //先获取原本书签的所有内容
    this.fxapi.CallFrameAPI("getBookmarks",function(data){
      if (callback) {
        callback(data);
      }
    });
  };
}
