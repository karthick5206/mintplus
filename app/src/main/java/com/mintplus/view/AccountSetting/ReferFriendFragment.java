package com.mintplus.view.AccountSetting;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.RelativeLayout;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.widget.AppCompatImageView;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;

import com.flipboard.bottomsheet.BottomSheetLayout;
import com.flipboard.bottomsheet.commons.IntentPickerSheetView;
import com.google.android.gms.tasks.Task;
import com.google.firebase.dynamiclinks.DynamicLink;
import com.google.firebase.dynamiclinks.FirebaseDynamicLinks;
import com.google.firebase.dynamiclinks.ShortDynamicLink;
import com.kaopiz.kprogresshud.KProgressHUD;
import com.mintplus.R;
import com.mintplus.data.network.request.CommonRequest;
import com.mintplus.data.viewmodel.AccountViewModel;
import com.mintplus.di.modules.PreferenceManager;
import com.mintplus.di.utility.Utils;

import org.apache.commons.lang3.text.WordUtils;

import java.util.concurrent.Executor;

import butterknife.BindView;
import butterknife.ButterKnife;
import butterknife.OnClick;
import dagger.hilt.android.AndroidEntryPoint;

@AndroidEntryPoint
public class ReferFriendFragment extends Fragment implements View.OnClickListener {

    @BindView(R.id.invitenow)
    AppCompatTextView mInvitenowButton;
    @BindView(R.id.referralinvite)
    AppCompatTextView mReferralInvite;
    @BindView(R.id.pointsnotes)
    AppCompatTextView mReferralnotes;
    @BindView(R.id.referralcodevalue)
    AppCompatTextView mReferralcode;
    @BindView(R.id.copycontent)
    AppCompatImageView mCopyContent;
    @BindView(R.id.parentlayout)
    RelativeLayout mParentLayout;
    @BindView(R.id.totalreferralvalue)
    AppCompatTextView mReferralRewardsPoints;
    @BindView(R.id.bottomsheet)
    BottomSheetLayout mBottomSheet;

    private KProgressHUD mKProgressHUD;
    private AccountViewModel mAccountViewModel;
    private String mReferralcodevalue = null,mName=null;
    private Uri mInvitationUrlUri;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View aView = inflater.inflate(R.layout.fragment_referfriend, container, false);
        mAccountViewModel = new ViewModelProvider(this).get(AccountViewModel.class);
        ButterKnife.bind(this, aView);
        return aView;
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        super.onViewCreated(view, savedInstanceState);
        Variableinit();
    }

    private void Variableinit() {
        mReferralnotes.setText("1 Points = \u20b91 reward");
        mKProgressHUD = KProgressHUD.create(getActivity())
                .setStyle(KProgressHUD.Style.SPIN_INDETERMINATE)
                .setCancellable(true)
                .setAnimationSpeed(2)
                .setDimAmount(0.5f);
        mReferralInvite = getView().findViewById(R.id.referralinvite);
        mKProgressHUD.show();
        CommonRequest aRequest = new CommonRequest();
        aRequest.CustomerSK = PreferenceManager.getPrefInstance(getActivity()).getCustomerData().CustomerSK;
        aRequest.Type = "1";
        mAccountViewModel.InviteReferrals(aRequest);
        listenfordata();
    }

    private void listenfordata() {
        mAccountViewModel.InviteReferralsLiveData.observe(getViewLifecycleOwner(), referraldata -> {
            if (Utils.isSuccess(referraldata.ServerMsg)) {
                mKProgressHUD.dismiss();
                if (referraldata.CustomerData.Type == 1) {

                    mReferralInvite.setText("Share your referral link and invite your friends via SMS/Email/ Whatsapp. You can earn " + referraldata.CustomerData.Rewardpoints + " points for each referrals");
                    mReferralcode.setText(referraldata.CustomerData.ReferralCode);
                    mReferralcodevalue = referraldata.CustomerData.ReferralCode;
                    mName=referraldata.CustomerData.Name;
                    int aTotalRef = referraldata.CustomerData.AvailableRewards;
                    if (aTotalRef > 0) {
                        mReferralRewardsPoints.setText("Your reward points is " + referraldata.CustomerData.AvailableRewards + " = \u20b9" + aTotalRef);
                    }

                    String aUrl_prefix = "https://mintplus.page.link";
                    String aLink = "http://136.185.12.181/?invitedby=" + mReferralcodevalue;
                    getInvitationURL(aLink, aUrl_prefix);
                }
            }
        });
    }

    private Uri getInvitationURL(String aLink, String aURIprefix) {
        final Uri[] aInviURL = {null};
        Task<ShortDynamicLink> shortLinkTask = FirebaseDynamicLinks.getInstance().createDynamicLink()
                .setLink(Uri.parse(aLink))
                .setDomainUriPrefix(aURIprefix)
                .setAndroidParameters(new DynamicLink.AndroidParameters.Builder("com.mintplus").build())
                .buildShortDynamicLink(ShortDynamicLink.Suffix.SHORT)

                // .buildShortDynamicLink()
                .addOnCompleteListener(getActivity(), task -> {
                    if (task.isSuccessful()) {
                        // Short link created
                        Uri shortLink = task.getResult().getShortLink();
                        aInviURL[0] = shortLink;
                        mInvitationUrlUri = Uri.parse(aInviURL[0].toString());
                    }
                });
        return aInviURL[0];
    }


    @OnClick({R.id.copycontent, R.id.invitenow})
    public void onClick(View v) {
        switch (v.getId()) {
            case R.id.copycontent:
                Utils.ShowSnackbar("Referral code copied..", mParentLayout);
                break;
            case R.id.invitenow:
                try {
                    String aLink=mInvitationUrlUri.toString();
                    String aName = WordUtils.capitalize(mName);
                    String aContent=aName+" wants to refer to their favourite app mint+. Download the mint+ app "+aLink +" or search in your playstore. Your referral code is: "+mReferralcodevalue;
                    Intent intent = new Intent(Intent.ACTION_SEND);
                    intent.putExtra(Intent.EXTRA_TEXT, aContent);
                    intent.setType("text/plain");
                    mBottomSheet.showWithSheetView(new IntentPickerSheetView(getActivity(), intent, "Share with", activityInfo -> {
                        mBottomSheet.dismissSheet();
                        getActivity().startActivity(activityInfo.getConcreteIntent(intent));

                    }));
                } catch (Exception e) {
                    e.printStackTrace();
                }
                break;
        }
    }
}
