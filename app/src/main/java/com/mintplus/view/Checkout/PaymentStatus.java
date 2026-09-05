package com.mintplus.view.Checkout;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.widget.AppCompatImageView;
import androidx.appcompat.widget.AppCompatTextView;

import com.bumptech.glide.Glide;
import com.google.android.material.bottomsheet.BottomSheetDialogFragment;
import com.google.gson.Gson;
import com.mintplus.R;
import com.mintplus.data.network.response.Payresponse;

import butterknife.ButterKnife;

public class PaymentStatus extends BottomSheetDialogFragment {

    public static PaymentStatus newInstance(String aContents) {
        PaymentStatus aPaymentBottomSheet = new PaymentStatus();
        Bundle bundle = new Bundle();
        bundle.putSerializable("contents", aContents);
        aPaymentBottomSheet.setArguments(bundle);
        return aPaymentBottomSheet;
    }

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View aView = inflater.inflate(R.layout.bottomsheet_paymentstatus, container, false);
        ButterKnife.bind(this, aView);
        return aView;
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        super.onViewCreated(view, savedInstanceState);
        Variableinit();
    }

    private void Variableinit() {
        Payresponse aPayModel = new Gson().fromJson(getArguments().getString("contents"), Payresponse.class);
        AppCompatImageView aPayStatusIcon = getView().findViewById(R.id.paymentstatusicon);
        AppCompatTextView aTransDetails = getView().findViewById(R.id.transactiondetailmsg);
        AppCompatTextView aOrderIDDetails = getView().findViewById(R.id.orderiddetails);
        AppCompatTextView aOrderAmtDetails = getView().findViewById(R.id.orderamtdetails);
        AppCompatTextView aOrderrefDetails = getView().findViewById(R.id.orderrefnodetails);
        AppCompatTextView aOrderPaymodeDetails = getView().findViewById(R.id.orderpaymodedetails);
        AppCompatTextView aOrderTransTimeDetails = getView().findViewById(R.id.ordertxtimedetails);
        AppCompatTextView aOrderSignatureDetails = getView().findViewById(R.id.ordersignaturedetails);
        if (aPayModel.txStatus.equalsIgnoreCase("SUCCESS")) {
            Glide.with(getActivity()).load(R.drawable.ic_paymentsuccess).into(aPayStatusIcon);
            aTransDetails.setText("Transaction Successfull");
        } else {
            Glide.with(getActivity()).load(R.drawable.ic_paymentfailure).into(aPayStatusIcon);
            aTransDetails.setText("Transaction Failure");
        }
        aOrderIDDetails.setText("ORDER ID: " + aPayModel.orderId);
        aOrderAmtDetails.setText("ORDER AMOUNT: " + aPayModel.orderAmount);
        aOrderrefDetails.setText("REFERENCE ID: " + aPayModel.referenceId);
        aOrderPaymodeDetails.setText("PAYMENT MODE: " + aPayModel.referenceId);
        aOrderPaymodeDetails.setText("SIGNATURE: " + aPayModel.signature);
        aOrderTransTimeDetails.setText("TRANSACTION TIME: " + aPayModel.txTime);
        aOrderSignatureDetails.setText("SIGNATURE: " + aPayModel.signature);

    }
}
